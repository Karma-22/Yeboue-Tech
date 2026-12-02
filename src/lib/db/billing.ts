import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { assertWritable, db, isDocId, many, one } from "./core";
import type { Payment, PaymentClaim, Promo, Subscription } from "./types";

/* L'argent : les paiements, ceux que les gérants annoncent, et les codes promo (ARCHITECTURE.md §6.9). */

const payments = () => db().collection("payments");
const claims = () => db().collection("paymentClaims");
const promos = () => db().collection("promos");
const counters = () => db().collection("settings").doc("counters");
const establishments = () => db().collection("establishments");

type PaymentData = Omit<Payment, "id">;

/** Le code promo tel qu'il se range : capitales et chiffres. */
export const promoKey = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);

/**
 * Enregistre un paiement et prolonge l'abonnement, en une seule opération : soit
 * les deux, soit rien. `next` calcule le nouvel abonnement à partir de l'actuel,
 * relu dans la transaction : deux paiements au même instant s'ajoutent.
 */
export async function payEstablishment(
  input: Omit<PaymentData, "createdAt" | "number" | "until" | "before" | "after">,
  next: (current: Subscription | null) => Subscription,
  claimId?: string,
): Promise<Payment | null> {
  await assertWritable();
  const ref = payments().doc();
  const now = Date.now();
  const year = new Date(now).getUTCFullYear();
  return db().runTransaction(async (transaction) => {
    const home = establishments().doc(input.establishmentId);
    const claimRef = claimId && isDocId(claimId) ? claims().doc(claimId) : null;
    const [establishment, counter, claim] = await Promise.all([
      transaction.get(home),
      transaction.get(counters()),
      claimRef ? transaction.get(claimRef) : null,
    ]);
    if (!establishment.exists) return null;
    // Déjà confirmé par un collègue : on n'encaisse pas deux fois.
    if (claim && claim.get("status") !== "pending") return null;

    const before = (establishment.get("subscription") as Subscription | null) ?? null;
    const after = next(before);
    const receipts = (counter.data()?.receipts ?? {}) as Record<string, number>;
    const rank = (receipts[year] ?? 0) + 1;
    const data: PaymentData = {
      ...input,
      createdAt: now,
      number: `YT-${year}-${String(rank).padStart(4, "0")}`,
      until: after.periodEndsAt ?? now,
      ...(before ? { before } : {}),
      after,
    };
    transaction.set(counters(), { receipts: { [year]: rank } }, { merge: true });
    transaction.create(ref, data);
    transaction.update(home, { subscription: after, updatedAt: now });
    if (claimRef) transaction.update(claimRef, { status: "accepted", closedAt: now });
    if (input.promo) transaction.set(promos().doc(input.promo), { uses: FieldValue.increment(1) }, { merge: true });
    return { ...data, id: ref.id };
  });
}

export async function getPaymentById(id: string): Promise<Payment | null> {
  return isDocId(id) ? one<PaymentData>(await payments().doc(id).get()) : null;
}

const same = (a: Subscription | null | undefined, b: Subscription | null | undefined) =>
  Boolean(a && b) && a!.plan === b!.plan && a!.trialEndsAt === b!.trialEndsAt && a!.periodEndsAt === b!.periodEndsAt;

/**
 * Annule un paiement saisi par erreur. La ligne reste, barrée. Si l'abonnement n'a
 * pas bougé depuis, il revient où il était ; sinon, c'est à l'administration de
 * corriger la date, et `restored` le dit.
 */
export async function voidPayment(id: string, reason: string): Promise<{ payment: Payment; restored: boolean } | null> {
  await assertWritable();
  if (!isDocId(id)) return null;
  const ref = payments().doc(id);
  return db().runTransaction(async (transaction) => {
    const payment = one<PaymentData>(await transaction.get(ref));
    if (!payment || payment.voidedAt) return null;
    const home = establishments().doc(payment.establishmentId);
    const current = ((await transaction.get(home)).get("subscription") as Subscription | null) ?? null;
    const restored = Boolean(payment.before) && same(current, payment.after);
    const now = Date.now();
    transaction.update(ref, { voidedAt: now, voidReason: reason });
    if (restored) transaction.update(home, { subscription: payment.before!, updatedAt: now });
    return { payment, restored };
  });
}

/* ——— « J'ai payé » ——— */

const MAX_PENDING = 3;

/** Rend `null` si ce gérant a déjà trop d'annonces en attente. */
export async function createClaim(input: Omit<PaymentClaim, "id" | "createdAt" | "closedAt" | "status" | "reason">): Promise<PaymentClaim | null> {
  await assertWritable();
  const pending = await claims().where("establishmentId", "==", input.establishmentId).where("status", "==", "pending").count().get();
  if (pending.data().count >= MAX_PENDING) return null;
  const data: Omit<PaymentClaim, "id"> = { ...input, status: "pending", reason: "", createdAt: Date.now(), closedAt: null };
  return { ...data, id: (await claims().add(data)).id };
}

export async function getClaim(id: string): Promise<PaymentClaim | null> {
  return isDocId(id) ? one<Omit<PaymentClaim, "id">>(await claims().doc(id).get()) : null;
}

export async function listPendingClaims(): Promise<PaymentClaim[]> {
  const snapshot = await claims().where("status", "==", "pending").limit(200).get();
  return many<Omit<PaymentClaim, "id">>(snapshot).sort((a, b) => a.createdAt - b.createdAt);
}

export async function listClaimsOf(establishmentId: string): Promise<PaymentClaim[]> {
  const snapshot = await claims().where("establishmentId", "==", establishmentId).get();
  return many<Omit<PaymentClaim, "id">>(snapshot).sort((a, b) => b.createdAt - a.createdAt);
}

export async function refuseClaim(id: string, reason: string): Promise<boolean> {
  await assertWritable();
  if (!isDocId(id)) return false;
  const ref = claims().doc(id);
  return db().runTransaction(async (transaction) => {
    if ((await transaction.get(ref)).get("status") !== "pending") return false;
    transaction.update(ref, { status: "refused", reason, closedAt: Date.now() });
    return true;
  });
}

/* ——— Codes promo ——— */

export async function listPromos(): Promise<Promo[]> {
  return many<Omit<Promo, "id">>(await promos().limit(100).get()).sort((a, b) => b.createdAt - a.createdAt);
}

export async function getPromo(text: string): Promise<Promo | null> {
  const key = promoKey(text);
  return key ? one<Omit<Promo, "id">>(await promos().doc(key).get()) : null;
}

/** Faux si ce code existe déjà. */
export async function createPromo(key: string, input: Omit<Promo, "id" | "uses" | "createdAt" | "active">): Promise<boolean> {
  await assertWritable();
  const ref = promos().doc(key);
  return db().runTransaction(async (transaction) => {
    if ((await transaction.get(ref)).exists) return false;
    transaction.create(ref, { ...input, uses: 0, active: true, createdAt: Date.now() });
    return true;
  });
}

export async function setPromoActive(key: string, active: boolean): Promise<void> {
  await assertWritable();
  if (isDocId(key)) await promos().doc(key).update({ active });
}
