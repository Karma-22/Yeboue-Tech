import "server-only";

import { db, forgetLockState, LOCK_PATH } from "./core";

/*
 * L'alarme de la base : ses comptages et son verrou (REPONSES.md, section J).
 * Ces écritures-là ne passent pas par `assertWritable()` : l'alarme doit pouvoir
 * travailler, et verrouiller, même quand la base est déjà verrouillée.
 */

export type Counts = Record<string, number>;

export interface WatchState {
  counts: Counts;
  checkedAt: number;
  /** Un effacement voulu par l'administration est en cours : l'alarme attend qu'il soit fini. */
  pausedUntil?: number;
}

export interface BackupState {
  at: number;
  documents: number;
}

export interface LockState {
  active: true;
  reason: string;
  since: number;
  /** Les comptages juste avant et juste après la chute, pour savoir quoi restaurer. */
  before?: Counts;
  after?: Counts;
}

const system = () => db().collection(LOCK_PATH.collection);
const WATCH_DOC = "watch";

/**
 * Le nombre de documents de chaque collection, où qu'elle soit rangée
 * (par exemple les commandes de tous les établissements à la fois).
 * Un comptage coûte une lecture par tranche de 1 000 documents.
 */
export async function countDocuments(collectionIds: readonly string[]): Promise<Counts> {
  const entries = await Promise.all(
    collectionIds.map(async (id) => [id, (await db().collectionGroup(id).count().get()).data().count] as const),
  );
  return Object.fromEntries(entries);
}

export async function getWatchState(): Promise<WatchState | null> {
  const snapshot = await system().doc(WATCH_DOC).get();
  return snapshot.exists ? (snapshot.data() as WatchState) : null;
}

export async function saveWatchState(state: WatchState): Promise<void> {
  await system().doc(WATCH_DOC).set(state);
}

const PURGE_MS = 2 * 60 * 1000;

/**
 * Encadre un effacement voulu (un restaurant de test, la corbeille, un compte) :
 * l'alarme ne doit pas le prendre pour une attaque. Elle attend pendant
 * l'effacement, puis repart d'un comptage sans ce qui a été effacé.
 */
export async function expectDrop(purge: () => Promise<Counts>): Promise<Counts> {
  const ref = system().doc(WATCH_DOC);
  const known = (await ref.get()).exists;
  if (known) await ref.update({ pausedUntil: Date.now() + PURGE_MS });
  const dropped = await purge();
  if (known) {
    await db().runTransaction(async (transaction) => {
      const state = (await transaction.get(ref)).data() as WatchState | undefined;
      if (!state) return;
      const counts = { ...state.counts };
      for (const [collection, count] of Object.entries(dropped)) {
        if (counts[collection] !== undefined) counts[collection] = Math.max(0, counts[collection] - count);
      }
      transaction.update(ref, { counts, pausedUntil: 0 });
    });
  }
  return dropped;
}

/** La dernière sauvegarde réussie, écrite par scripts/sauvegarde.mjs. */
export async function getBackupState(): Promise<BackupState | null> {
  const snapshot = await system().doc("backup").get();
  return snapshot.exists ? (snapshot.data() as BackupState) : null;
}

/** Le verrou en place, ou `null` si la base est ouverte. */
export async function getLock(): Promise<LockState | null> {
  const snapshot = await system().doc(LOCK_PATH.doc).get();
  return snapshot.exists && snapshot.get("active") === true ? (snapshot.data() as LockState) : null;
}

/** Verrouille la base : à partir de là, le site ne peut plus rien écrire ni effacer. */
export async function lockDatabase(reason: string, counts: { before: Counts; after: Counts }): Promise<void> {
  const lock: LockState = { active: true, reason, since: Date.now(), ...counts };
  await system().doc(LOCK_PATH.doc).set(lock);
  forgetLockState();
}
