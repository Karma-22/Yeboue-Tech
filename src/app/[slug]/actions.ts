"use server";

import { after } from "next/server";
import { z } from "zod";
import { isLockedError } from "@/lib/db/core";
import { createReview, getOrder, nudgeOrder, setOrderStatus, TransitionError } from "@/lib/db/orders";
import { getTab, getTabOrders } from "@/lib/db/tabs";
import { loadPublicPage } from "@/lib/public/load";
import { publicView } from "@/lib/public/view";
import { notifyStaff } from "@/lib/push/notify";
import { getCatalog } from "@/lib/settings/load";
import { allow, clientKey, deviceKey, deviceTag } from "@/lib/utils/rate-limit";

/*
 * Ce que les clients d'un établissement font sans compte sur la page de suivi :
 * annuler, relancer, laisser un avis. Choisir et envoyer passent par /api/table.
 */

const MINUTE = 60_000;

export type GuestResult = { ok: true } | { ok: false; reason: "late" | "wait" | "error" };

/** La table annule sa commande. Seulement tant que personne ne l'a acceptée. */
export async function cancelOrder(slug: string, orderId: string): Promise<GuestResult> {
  if (!allow(`cancel:${await clientKey()}`, 60, MINUTE)) return { ok: false, reason: "wait" };
  const page = await loadPublicPage(slug);
  if (!page) return { ok: false, reason: "error" };
  try {
    const order = await setOrderStatus(page.establishment.id, String(orderId), "cancelled", { by: "guest" });
    after(() => notifyStaff(order, "cancelled"));
    return { ok: true };
  } catch (error) {
    if (error instanceof TransitionError) return { ok: false, reason: "late" };
    if (isLockedError(error)) return { ok: false, reason: "error" };
    throw error;
  }
}

/** Personne n'a répondu : le client relance le personnel. Le serveur décide si ce n'est pas trop tôt. */
export async function nudge(slug: string, orderId: string): Promise<GuestResult> {
  if (!allow(`nudge:${await clientKey()}`, 60, MINUTE)) return { ok: false, reason: "wait" };
  const page = await loadPublicPage(slug);
  if (!page) return { ok: false, reason: "error" };
  try {
    const order = await nudgeOrder(page.establishment.id, String(orderId));
    if (!order) return { ok: false, reason: "wait" };
    after(() => notifyStaff(order, "nudge"));
    return { ok: true };
  } catch (error) {
    if (isLockedError(error)) return { ok: false, reason: "error" };
    throw error;
  }
}

const reviewSchema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(500) });

/** L'avis d'un client, une fois servi. Un par téléphone et par addition. `id` : l'addition, ou une commande d'avant les additions. */
export async function sendReview(
  slug: string,
  id: string,
  rating: unknown,
  comment: unknown,
): Promise<{ ok: boolean; message: string }> {
  if (!allow(`review:${await clientKey()}`, 60, MINUTE)) return { ok: false, message: "Patientez une minute." };
  const parsed = reviewSchema.safeParse({ rating, comment });
  if (!parsed.success) return { ok: false, message: "Choisissez une note de 1 à 5." };

  const page = await loadPublicPage(slug);
  if (!page || !publicView(page.establishment, false, await getCatalog()).reviews) {
    return { ok: false, message: "Les avis ne sont pas ouverts ici." };
  }
  const establishmentId = page.establishment.id;
  const tab = await getTab(establishmentId, String(id));
  const order = tab ? null : await getOrder(establishmentId, String(id));
  const served = tab ? tab.status === "paid" || (await getTabOrders(tab)).some((one) => one.status === "served") : order?.status === "served";
  if (!served) return { ok: false, message: "Vous pourrez donner votre avis une fois servi." };

  try {
    const review = { ...parsed.data, orderId: order?.id ?? null, ...(tab ? { tabId: tab.id } : {}) };
    const isNew = await createReview(establishmentId, `${tab?.id ?? order!.id}-${deviceTag(await deviceKey())}`, review);
    if (!isNew) return { ok: false, message: "Votre avis est déjà enregistré. Merci !" };
  } catch (error) {
    if (isLockedError(error)) return { ok: false, message: "Les avis sont suspendus un instant. Réessayez plus tard." };
    throw error;
  }
  return { ok: true, message: "Merci pour votre avis." };
}
