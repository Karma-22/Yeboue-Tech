import type { Tab } from "@/lib/db/types";
import type { OrderProblem } from "@/lib/orders/rules";
import type { TabChange, TabHint } from "@/lib/orders/tab";

/*
 * Ce que se disent un téléphone et le serveur autour du panier de la table
 * (ARCHITECTURE.md §6.5). Une adresse fixe, `/api/table`, plutôt qu'une action
 * de Next.js : les actions s'exécutent une par une, et un téléphone resté ouvert
 * pendant une mise en ligne ne les retrouve plus.
 *
 * `seq` grandit à chaque message. Sur un réseau lent, un changement peut arriver
 * après l'envoi qu'il précédait : sans ce numéro, il remettrait dans le panier
 * des plats déjà partis en cuisine.
 */

export type TableRequest =
  /**
   * S'asseoir. On regarde, on ne compte pas encore comme une personne : cela
   * vient avec le premier geste. `with` répond à « Êtes-vous avec eux ? » : une
   * addition, ou « new ».
   */
  | { op: "join"; with?: string }
  /** Relire l'addition, quand l'écoute en direct n'est pas là. */
  | { op: "look"; tabId: string }
  | { op: "save"; tabId: string; seq: number; changes: TabChange[] }
  /** « Pas avec eux ? » */
  | { op: "leave"; tabId: string }
  | { op: "send"; tabId: string; seq: number; requestId: string; changes: TabChange[] };

/**
 * `device` : l'empreinte de ce téléphone ; il se reconnaît par elle dans
 * l'addition. `now` : l'heure du serveur, celle d'un téléphone n'est jamais tout
 * à fait la même.
 */
export type TableAnswer =
  | { ok: true; kind: "in"; tab: Tab; device: string; now: number }
  | { ok: true; kind: "ask"; hints: TabHint[]; now: number }
  | { ok: true; kind: "sent"; tab: Tab; device: string; repeated: boolean; now: number }
  | { ok: false; problem: OrderProblem; itemId?: string; now: number };

/** Où se trouve le téléphone : l'établissement, et ce qui suit `/t/` dans l'adresse du QR Code. */
export interface TablePlace {
  slug: string;
  ref: string;
}

/** Appelle le serveur. Échoue si Internet coupe, ou si le serveur ne répond pas. */
export async function callTable(place: TablePlace, request: TableRequest): Promise<TableAnswer> {
  const response = await fetch("/api/table", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...place, ...request }),
    // Un envoi déjà parti va au bout, même si la page se ferme.
    keepalive: true,
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`/api/table : ${response.status}`);
  return (await response.json()) as TableAnswer;
}
