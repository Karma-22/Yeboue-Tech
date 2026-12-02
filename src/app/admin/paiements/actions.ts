"use server";

import { refresh, updateTag } from "next/cache";
import { PLANS } from "@/config/plans";
import { site } from "@/config/site";
import { trace } from "@/lib/admin/log";
import { requireAdmin } from "@/lib/auth/admin";
import { promoProblem, PROMO_PROBLEMS, quote } from "@/lib/billing/quote";
import { extendPeriod } from "@/lib/billing/subscription";
import { createPromo, getClaim, getPaymentById, getPromo, payEstablishment, refuseClaim, setPromoActive, voidPayment } from "@/lib/db/billing";
import { pageTag } from "@/lib/db/core";
import { getEstablishment } from "@/lib/db/establishments";
import type { Subscription } from "@/lib/db/types";
import { getUser } from "@/lib/db/users";
import { trySendEmail } from "@/lib/email/send";
import { getCatalog } from "@/lib/settings/load";
import { formatDate, formatPrice } from "@/lib/utils/format";
import { adminPaymentSchema, parseForm, promoSchema, reasonSchema, type FormState } from "@/lib/validation/forms";

/* L'argent : enregistrer, confirmer, annuler une erreur, les codes promo (ARCHITECTURE.md §6.9). */

interface Result {
  ok: boolean;
  message?: string;
}

/** L'abonnement après ce paiement. Un paiement peut arriver avant la fin de la création guidée : on part alors d'aujourd'hui. */
const extend = (plan: keyof typeof PLANS, months: number) => (current: Subscription | null) => {
  const now = Date.now();
  return extendPeriod(current ?? { plan, trialEndsAt: now, periodEndsAt: null, suspended: false }, plan, months, now);
};

/** Enregistre un paiement reçu, et prolonge l'abonnement d'autant. */
export async function recordPayment(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("payments.edit");
  const parsed = parseForm(adminPaymentSchema, formData);
  if ("state" in parsed) return parsed.state;
  const { establishmentId, plan, months, amount, method, reference } = parsed.data;
  const establishment = await getEstablishment(establishmentId);
  if (!establishment) return { message: "Cet établissement n'existe plus." };

  const promo = parsed.data.promo ? await getPromo(parsed.data.promo) : null;
  if (parsed.data.promo) {
    const problem = promoProblem(promo, Date.now());
    if (problem) return { errors: { promo: PROMO_PROBLEMS[problem] } };
  }
  const price = quote(await getCatalog(), plan, months, promo);
  const payment = await payEstablishment(
    {
      establishmentId,
      establishmentName: establishment.name,
      amount,
      plan,
      months,
      method,
      reference,
      recordedBy: admin.session.userId,
      listPrice: price.list,
      discount: Math.max(0, price.list - amount),
      ...(promo ? { promo: promo.id } : {}),
    },
    extend(plan, months),
  );
  if (!payment) return { message: "Cet établissement n'existe plus." };
  await trace(admin, {
    action: "Paiement enregistré",
    targetId: establishmentId,
    details: `${establishment.name} : ${formatPrice(amount)}, ${PLANS[plan].name}, ${months} mois. Reçu ${payment.number}, jusqu'au ${formatDate(payment.until ?? 0)}.`,
  });
  updateTag(pageTag(establishment.slug));
  refresh();
  return { ok: true, message: `Reçu ${payment.number}. L'abonnement court jusqu'au ${formatDate(payment.until ?? 0)}.` };
}

/** Le paiement annoncé est bien arrivé : il devient un vrai paiement, et le gérant reçoit son reçu. */
export async function acceptClaim(id: string): Promise<Result> {
  const admin = await requireAdmin("payments.edit");
  const claim = await getClaim(id);
  if (!claim || claim.status !== "pending") return { ok: false, message: "Ce paiement a déjà été traité." };
  const establishment = await getEstablishment(claim.establishmentId);
  if (!establishment) return { ok: false, message: "Cet établissement n'existe plus." };
  const { list } = quote(await getCatalog(), claim.plan, claim.months);
  const payment = await payEstablishment(
    {
      establishmentId: claim.establishmentId,
      establishmentName: establishment.name,
      amount: claim.amount,
      plan: claim.plan,
      months: claim.months,
      method: claim.method,
      reference: claim.reference,
      recordedBy: admin.session.userId,
      listPrice: list,
      discount: Math.max(0, list - claim.amount),
      ...(claim.promo ? { promo: claim.promo } : {}),
    },
    extend(claim.plan, claim.months),
    id,
  );
  if (!payment) return { ok: false, message: "Ce paiement a déjà été traité." };
  await trace(admin, {
    action: "Paiement confirmé",
    targetId: claim.establishmentId,
    details: `${establishment.name} : ${formatPrice(claim.amount)}, référence ${claim.reference}. Reçu ${payment.number}.`,
  });
  updateTag(pageTag(establishment.slug));
  refresh();
  const user = await getUser(claim.userId);
  if (user?.email) {
    await trySendEmail({
      to: user.email,
      subject: `Paiement reçu : ${formatPrice(claim.amount, "FCFA")}`,
      title: "Merci, votre paiement est arrivé.",
      intro: `L'abonnement de « ${establishment.name} » court jusqu'au ${formatDate(payment.until ?? 0)}.`,
      action: { label: "Voir mon reçu", url: `${site.url}/recu/${payment.id}` },
      outro: `Reçu ${payment.number}.`,
    });
  }
  return { ok: true, message: `Confirmé. Reçu ${payment.number}.` };
}

/** Le paiement annoncé n'est pas arrivé. Le gérant lit la raison dans son espace. */
export async function rejectClaim(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("payments.edit");
  const parsed = parseForm(reasonSchema, formData);
  if ("state" in parsed) return parsed.state;
  const claim = await getClaim(id);
  if (!claim || !(await refuseClaim(id, parsed.data.reason))) return { message: "Ce paiement a déjà été traité." };
  await trace(admin, { action: "Paiement refusé", targetId: claim.establishmentId, details: `${claim.establishmentName} : ${formatPrice(claim.amount)} (${parsed.data.reason})` });
  refresh();
  return { ok: true };
}

/** Une erreur de saisie. La ligne reste, barrée ; l'abonnement revient où il était, s'il n'a pas bougé depuis. */
export async function cancelPayment(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("payments.edit");
  const parsed = parseForm(reasonSchema, formData);
  if ("state" in parsed) return parsed.state;
  const result = await voidPayment(id, parsed.data.reason);
  if (!result) return { message: "Ce paiement est déjà annulé." };
  const { payment, restored } = result;
  await trace(admin, {
    action: "Paiement annulé",
    targetId: payment.establishmentId,
    details: `${payment.establishmentName} : ${formatPrice(payment.amount)} (${parsed.data.reason})${restored ? "" : ". Date de fin à corriger à la main"}`,
  });
  const establishment = await getEstablishment(payment.establishmentId);
  if (establishment) updateTag(pageTag(establishment.slug));
  refresh();
  return {
    ok: true,
    message: restored ? "Annulé. L'abonnement est revenu où il était." : "Annulé. L'abonnement a changé depuis : corrigez sa date de fin sur la fiche de l'établissement.",
  };
}

/** Le reçu, renvoyé par e-mail au propriétaire. */
export async function mailReceipt(id: string): Promise<Result> {
  await requireAdmin("payments.view");
  const payment = await getPaymentById(id);
  const establishment = payment && (await getEstablishment(payment.establishmentId));
  const owner = establishment && (await getUser(establishment.ownerId));
  if (!payment?.number || !owner?.email) return { ok: false, message: "Aucune adresse où l'envoyer." };
  const sent = await trySendEmail({
    to: owner.email,
    subject: `Votre reçu ${payment.number}`,
    title: "Votre reçu",
    intro: `Paiement de ${formatPrice(payment.amount, "FCFA")} pour « ${payment.establishmentName} ».`,
    action: { label: "Voir le reçu", url: `${site.url}/recu/${payment.id}` },
    outro: "Vous pouvez l'imprimer, ou l'enregistrer en PDF.",
  });
  return sent ? { ok: true, message: "Envoyé." } : { ok: false, message: "L'e-mail n'a pas pu partir." };
}

/* ——— Codes promo ——— */

export async function addPromo(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("payments.edit");
  const parsed = parseForm(promoSchema, formData);
  if ("state" in parsed) return parsed.state;
  const { code, percent, maxUses, endsAt, note } = parsed.data;
  // Une date choisie vaut jusqu'au soir de ce jour-là.
  const done = await createPromo(code, { percent, maxUses, note, endsAt: endsAt === null ? null : endsAt + 86_399_999 });
  if (!done) return { errors: { code: "Ce code existe déjà." } };
  await trace(admin, { action: "Code promo créé", targetId: code, details: `${code} : −${percent} %, ${maxUses} fois` });
  refresh();
  return { ok: true, message: `Le code ${code} est prêt.` };
}

export async function togglePromo(code: string, active: boolean): Promise<Result> {
  const admin = await requireAdmin("payments.edit");
  await setPromoActive(code, active);
  await trace(admin, { action: active ? "Code promo réactivé" : "Code promo arrêté", targetId: code, details: code });
  refresh();
  return { ok: true };
}
