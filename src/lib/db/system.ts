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
