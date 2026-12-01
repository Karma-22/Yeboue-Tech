import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { canNudge, canTransition } from "@/lib/orders/rules";
import { dishesOf, giveBack, isDue } from "@/lib/orders/tab";
import { assertWritable, dayKey, db, isDocId, many, one } from "./core";
import type { DayStats, Order, OrderStatus, Review, Tab } from "./types";

/* Les commandes, une fois envoyées. Le panier et l'envoi sont dans tabs.ts. */

const establishment = (id: string) => db().collection("establishments").doc(id);
const orders = (establishmentId: string) => establishment(establishmentId).collection("orders");
const stats = (establishmentId: string) => establishment(establishmentId).collection("stats");
const reviews = (establishmentId: string) => establishment(establishmentId).collection("reviews");

type OrderData = Omit<Order, "id">;

/** La commande ne peut pas passer à cet état depuis le sien. */
export class TransitionError extends Error {
  constructor(from: OrderStatus, to: OrderStatus) {
    super(`Une commande « ${from} » ne peut pas devenir « ${to} ».`);
    this.name = "TransitionError";
  }
}

export async function getOrder(establishmentId: string, orderId: string): Promise<Order | null> {
  if (!isDocId(orderId)) return null;
  return one<OrderData>(await orders(establishmentId).doc(orderId).get());
}

/** Les commandes passées depuis un instant donné, les plus récentes d'abord. */
export async function listOrdersSince(establishmentId: string, since: number): Promise<Order[]> {
  return many<OrderData>(
    await orders(establishmentId).where("createdAt", ">=", since).orderBy("createdAt", "desc").limit(200).get(),
  );
}

/**
 * Fait avancer une commande. Refuse tout changement hors du cycle prévu. Rend la
 * commande, telle qu'elle est maintenant. Annulée par la table ou refusée avant
 * d'être acceptée, elle revient dans le panier : on corrige, et on renvoie.
 */
export async function setOrderStatus(
  establishmentId: string,
  orderId: string,
  status: OrderStatus,
  { rejectReason = "", by = "staff" }: { rejectReason?: string; by?: "staff" | "guest" } = {},
): Promise<Order> {
  await assertWritable();
  if (!isDocId(orderId)) throw new Error("Commande introuvable.");
  const ref = orders(establishmentId).doc(orderId);
  return db().runTransaction(async (transaction) => {
    const current = one<OrderData>(await transaction.get(ref));
    if (!current) throw new Error("Commande introuvable.");
    if (!canTransition(current.status, status, by)) throw new TransitionError(current.status, status);
    const tabRef = current.tabId ? establishment(establishmentId).collection("tabs").doc(current.tabId) : null;
    const tab = tabRef && !isDue({ status }) ? one<Omit<Tab, "id">>(await transaction.get(tabRef)) : null;
    const now = Date.now();
    const patch = { status, rejectReason, updatedAt: now, ...(status === "cancelled" ? { cancelledBy: by } : {}) };
    transaction.update(ref, patch);
    if (tab && tabRef) {
      const returns = current.by === "guest" && current.status === "new" && tab.status === "open";
      transaction.update(tabRef, {
        ...(returns ? { ...giveBack(tab, current), returned: { by, reason: rejectReason } } : {}),
        ...(by === "guest" ? { touchedAt: now } : {}),
        total: tab.total - current.total,
        dishes: tab.dishes - dishesOf(current.lines),
        rev: tab.rev + 1,
      });
    }
    // Une commande refusée ou annulée ne compte plus dans le chiffre du jour.
    if (status === "rejected" || status === "cancelled") {
      transaction.set(
        stats(establishmentId).doc(dayKey(current.createdAt)),
        { orders: FieldValue.increment(-1), revenue: FieldValue.increment(-current.total) },
        { merge: true },
      );
    }
    return { ...current, ...patch };
  });
}

/** Le client relance le personnel. Rend la commande si la relance est acceptée, `null` s'il est trop tôt ou trop tard. */
export async function nudgeOrder(establishmentId: string, orderId: string): Promise<Order | null> {
  await assertWritable();
  if (!isDocId(orderId)) return null;
  const ref = orders(establishmentId).doc(orderId);
  return db().runTransaction(async (transaction) => {
    const current = one<OrderData>(await transaction.get(ref));
    const now = Date.now();
    if (!current || !canNudge(current, now)) return null;
    const patch = { nudgedAt: now, nudges: (current.nudges ?? 0) + 1 };
    transaction.update(ref, patch);
    return { ...current, ...patch };
  });
}

/* ——— Compteurs du jour ——— */

export async function recordScan(establishmentId: string): Promise<void> {
  await assertWritable();
  await stats(establishmentId)
    .doc(dayKey(Date.now()))
    .set({ scans: FieldValue.increment(1) }, { merge: true });
}

export async function recordWhatsappOrder(establishmentId: string): Promise<void> {
  await assertWritable();
  await stats(establishmentId)
    .doc(dayKey(Date.now()))
    .set({ whatsappOrders: FieldValue.increment(1) }, { merge: true });
}

/** Les compteurs des derniers jours, du plus ancien au plus récent ; les jours sans activité sont à zéro. */
export async function getStats(establishmentId: string, days: number): Promise<DayStats[]> {
  const today = Date.now();
  const keys = Array.from({ length: days }, (_, index) => dayKey(today - (days - 1 - index) * 86_400_000));
  const snapshots = await db().getAll(...keys.map((key) => stats(establishmentId).doc(key)));
  return snapshots.map((snapshot, index) => {
    const data = (snapshot.data() ?? {}) as Partial<DayStats>;
    return {
      date: keys[index],
      scans: data.scans ?? 0,
      orders: data.orders ?? 0,
      revenue: data.revenue ?? 0,
      whatsappOrders: data.whatsappOrders ?? 0,
    };
  });
}

/* ——— Avis ——— */

/** Un avis par téléphone et par addition : c'est ce que dit l'identifiant. Faux s'il a déjà été donné. */
export async function createReview(establishmentId: string, id: string, input: Omit<Review, "id" | "createdAt">): Promise<boolean> {
  await assertWritable();
  const ref = reviews(establishmentId).doc(id);
  return db().runTransaction(async (transaction) => {
    if ((await transaction.get(ref)).exists) return false;
    transaction.create(ref, { ...input, createdAt: Date.now() });
    return true;
  });
}

export async function hasReview(establishmentId: string, id: string): Promise<boolean> {
  return (await reviews(establishmentId).doc(id).get()).exists;
}

export async function listReviews(establishmentId: string, limit = 100): Promise<Review[]> {
  return many<Omit<Review, "id">>(await reviews(establishmentId).orderBy("createdAt", "desc").limit(limit).get());
}
