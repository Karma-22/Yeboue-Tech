import "server-only";

import type { DocumentSnapshot, Firestore, QuerySnapshot } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";

/*
 * Le seul dossier qui lit et écrit Firestore (ARCHITECTURE.md §14).
 * Ce fichier en regroupe les petits outils.
 */

export function db(): Firestore {
  return adminDb();
}

/*
 * Le verrou de la base (REPONSES.md, section J). Quand l'alarme voit des données
 * disparaître, elle pose `system/lock` : à partir de là, plus rien ne s'écrit ni
 * ne s'efface depuis le site, mais tout reste lisible (les menus restent en ligne).
 * Chaque fonction de ce dossier qui écrit commence par `assertWritable()` ;
 * un test vérifie qu'aucune n'est oubliée.
 */

export const LOCK_PATH = { collection: "system", doc: "lock" } as const;

/** Le verrou n'est relu qu'une fois toutes les 5 secondes par serveur, pour ne pas ralentir chaque écriture. */
const LOCK_CHECK_EVERY_MS = 5_000;
let lockCache: { locked: boolean; checkedAt: number } | null = null;

export class LockedError extends Error {
  constructor() {
    super("La base est verrouillée par l'alarme de sécurité : les modifications sont suspendues.");
    this.name = "LockedError";
  }
}

export function isLockedError(error: unknown): error is LockedError {
  return error instanceof Error && error.name === "LockedError";
}

/** Oublie l'état du verrou gardé en mémoire : la prochaine écriture le relira. */
export function forgetLockState(): void {
  lockCache = null;
}

/** Refuse toute écriture tant que la base est verrouillée. */
export async function assertWritable(): Promise<void> {
  const now = Date.now();
  if (!lockCache || now - lockCache.checkedAt > LOCK_CHECK_EVERY_MS) {
    const snapshot = await db().collection(LOCK_PATH.collection).doc(LOCK_PATH.doc).get();
    lockCache = { locked: snapshot.exists && snapshot.get("active") === true, checkedAt: now };
  }
  if (lockCache.locked) throw new LockedError();
}

/** Un identifiant venu d'une adresse ou d'un téléphone peut être n'importe quoi : celui-ci peut-il désigner un document ? */
export function isDocId(id: string): boolean {
  return /^[\w-]{1,64}$/.test(id);
}

/** Un document Firestore, avec son identifiant. `null` s'il n'existe pas. */
export function one<T>(snapshot: DocumentSnapshot): (T & { id: string }) | null {
  if (!snapshot.exists) return null;
  return { ...(snapshot.data() as T), id: snapshot.id };
}

export function many<T>(snapshot: QuerySnapshot): (T & { id: string })[] {
  return snapshot.docs.map((doc) => ({ ...(doc.data() as T), id: doc.id }));
}

/** L'étiquette de cache de la page publique d'un établissement. */
export function pageTag(slug: string): string {
  return `page:${slug}`;
}

/** Les étiquettes de cache des réglages du site et des annonces. */
export const SETTINGS_TAG = "site-settings";
export const ANNOUNCEMENTS_TAG = "announcements";

/** Aujourd'hui à Abidjan (UTC, sans heure d'été), au format `aaaa-mm-jj`. */
export function dayKey(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}
