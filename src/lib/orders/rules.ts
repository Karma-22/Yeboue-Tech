import type { Item, Order, OrderLine, OrderStatus } from "@/lib/db/types";

/* Le cycle d'une commande (ARCHITECTURE.md §9) : on n'avance que dans le sens des flèches. */

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  new: ["accepted", "rejected"],
  accepted: ["ready", "cancelled"],
  ready: ["served"],
  served: [],
  rejected: [],
  cancelled: [],
};

/** Le client ne peut qu'annuler, et seulement tant que personne n'a accepté. */
const GUEST_NEXT: Partial<Record<OrderStatus, OrderStatus[]>> = { new: ["cancelled"] };

export function canTransition(from: OrderStatus, to: OrderStatus, by: "staff" | "guest" = "staff"): boolean {
  return by === "guest" ? (GUEST_NEXT[from]?.includes(to) ?? false) : NEXT[from].includes(to);
}

/** Les relances du client : au bout de deux minutes sans réponse, puis toutes les deux minutes, trois fois au plus. */
export const NUDGE_AFTER_MS = 2 * 60_000;
export const MAX_NUDGES = 3;

/** Le client peut-il relancer le personnel maintenant ? */
export function canNudge(order: Pick<Order, "status" | "createdAt" | "nudgedAt" | "nudges">, now: number): boolean {
  // Cinq secondes de marge : l'horloge d'un téléphone n'est jamais tout à fait celle du serveur.
  return order.status === "new" && (order.nudges ?? 0) < MAX_NUDGES && now - (order.nudgedAt ?? order.createdAt) >= NUDGE_AFTER_MS - 5_000;
}

/** Les états où il reste quelque chose à faire. */
export function isOpen(status: OrderStatus): boolean {
  return NEXT[status].length > 0;
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Nouvelle",
  accepted: "En préparation",
  ready: "Prête",
  served: "Servie",
  rejected: "Refusée",
  cancelled: "Annulée",
};

/** Ce que lit le client sur sa page de suivi. */
export const CUSTOMER_STATUS: Record<OrderStatus, string> = {
  new: "Commande envoyée",
  accepted: "En préparation",
  ready: "Votre commande est prête",
  served: "Bon appétit",
  rejected: "Commande refusée",
  cancelled: "Commande annulée",
};

/** Le plus gros panier accepté, pour une grande table : au-delà, c'est une erreur ou un abus. */
export const MAX_LINES = 120;
export const MAX_QUANTITY = 50;

export interface CartEntry {
  itemId: string;
  quantity: number;
  /** Pour qui, quand plusieurs personnes remplissent le même panier. */
  who?: string;
}

export type CartError = "empty" | "too-large" | "unknown-item" | "unavailable" | "no-price";

/**
 * Pourquoi une commande n'a pas été prise. La page l'écrit dans la langue du client (shell-labels.ts).
 * « gone » : l'addition vient d'être payée, ou ce téléphone n'en fait plus partie.
 * « already » : quelqu'un d'autre à table vient d'envoyer, il ne reste rien dans le panier.
 * « resting » : le restaurant est fermé, ou en pause ; le panier est gardé.
 */
export type OrderProblem = CartError | "too-many" | "unreadable" | "closed" | "no-table" | "locked" | "gone" | "already" | "resting";

/**
 * Construit les lignes d'une commande à partir du panier envoyé par le
 * navigateur. Le navigateur ne donne que des identifiants et des quantités :
 * les noms et les prix sont relus ici, dans la carte de l'établissement.
 */
export function buildOrderLines(
  cart: CartEntry[],
  items: Pick<Item, "id" | "name" | "price" | "available">[],
): { lines: OrderLine[]; total: number } | { error: CartError; itemId?: string } {
  if (cart.length === 0) return { error: "empty" };
  if (cart.length > MAX_LINES) return { error: "too-large" };

  const byId = new Map(items.map((item) => [item.id, item]));
  // Le même article, pour la même personne, ne fait qu'une ligne.
  const merged = new Map<string, CartEntry>();
  for (const { itemId, quantity, who } of cart) {
    if (!Number.isInteger(quantity) || quantity < 1) return { error: "too-large" };
    const key = `${who ?? ""}/${itemId}`;
    merged.set(key, { itemId, who, quantity: (merged.get(key)?.quantity ?? 0) + quantity });
  }

  const lines: OrderLine[] = [];
  for (const { itemId, quantity, who } of merged.values()) {
    if (quantity > MAX_QUANTITY) return { error: "too-large", itemId };
    const item = byId.get(itemId);
    if (!item) return { error: "unknown-item", itemId };
    if (!item.available) return { error: "unavailable", itemId };
    if (item.price === null) return { error: "no-price", itemId };
    lines.push({ itemId, name: item.name, price: item.price, quantity, ...(who === undefined ? {} : { who }) });
  }

  return { lines, total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0) };
}
