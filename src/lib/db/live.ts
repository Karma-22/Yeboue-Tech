import { inMemoryPersistence, setPersistence, signInWithCustomToken } from "firebase/auth";
import { collection, doc, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { clientAuth } from "@/lib/firebase/client-auth";
import { clientDb } from "@/lib/firebase/client-firestore";
import type { Order, Tab } from "./types";

/*
 * Le seul accès direct du navigateur à la base (ARCHITECTURE.md §12) : écouter
 * les commandes et les additions en direct. Rien ne s'écrit d'ici ; les règles
 * Firestore n'autorisent que ces lectures.
 *
 * `live` dit si la réponse vient vraiment de la base. Quand Internet coupe, la
 * base répond depuis la mémoire du téléphone, sans erreur : sans cette
 * indication, un écran débranché passerait pour un écran à jour.
 */

const WITH_STATE = { includeMetadataChanges: true } as const;

const ordersOf = (establishmentId: string) => collection(clientDb(), "establishments", establishmentId, "orders");
const tabsOf = (establishmentId: string) => collection(clientDb(), "establishments", establishmentId, "tabs");

/** Les clients d'une table suivent leur addition : eux seuls en connaissent l'identifiant. */
export function watchTab(establishmentId: string, tabId: string, onChange: (tab: Tab | null, live: boolean) => void): () => void {
  return onSnapshot(
    doc(tabsOf(establishmentId), tabId),
    WITH_STATE,
    (snapshot) => onChange(snapshot.exists() ? ({ ...snapshot.data(), id: snapshot.id } as Tab) : null, !snapshot.metadata.fromCache),
    () => onChange(null, false),
  );
}

/** Le personnel écoute les additions qui ne sont pas encore payées. */
export function watchOpenTabs(
  establishmentId: string,
  onChange: (tabs: Tab[], live: boolean) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    query(tabsOf(establishmentId), where("status", "==", "open")),
    WITH_STATE,
    (snapshot) => onChange(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }) as Tab), !snapshot.metadata.fromCache),
    onError,
  );
}

/** Le client suit sa commande : il en connaît l'identifiant, impossible à deviner. */
export function watchOrder(
  establishmentId: string,
  orderId: string,
  onChange: (order: Order | null, live: boolean) => void,
): () => void {
  return onSnapshot(
    doc(ordersOf(establishmentId), orderId),
    WITH_STATE,
    (snapshot) => onChange(snapshot.exists() ? ({ ...snapshot.data(), id: snapshot.id } as Order) : null, !snapshot.metadata.fromCache),
    () => onChange(null, false),
  );
}

/** Ouvre la session Firebase du navigateur avec un jeton remis par le serveur. Rien n'est gardé une fois l'onglet fermé. */
export async function connectStaff(token: string): Promise<void> {
  const auth = clientAuth();
  await setPersistence(auth, inMemoryPersistence);
  await signInWithCustomToken(auth, token);
}

/** Le personnel écoute les commandes passées depuis `since`, les plus récentes d'abord. */
export function watchOrders(
  establishmentId: string,
  since: number,
  onChange: (orders: Order[], live: boolean) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    query(ordersOf(establishmentId), where("createdAt", ">=", since), orderBy("createdAt", "desc")),
    WITH_STATE,
    (snapshot) => onChange(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }) as Order), !snapshot.metadata.fromCache),
    onError,
  );
}
