import { EXPIRY } from "@/config/plans";
import { hasFeature, isPageOnline, subscriptionState, type Delays } from "@/lib/billing/subscription";
import type { Establishment } from "@/lib/db/types";
import { closedNow, closedText, type Closed } from "@/lib/orders/hours";

/** Ce que la page d'un établissement montre à ses clients, à cet instant (ARCHITECTURE.md §8). */
export interface PublicView {
  /** La page s'affiche ; sinon, le message « momentanément indisponible ». */
  online: boolean;
  /** Comment le client peut commander. */
  ordering: "table" | "whatsapp" | "none";
  /** Les clients peuvent laisser un avis après leur commande. */
  reviews: boolean;
  /**
   * Fermé (horaires) ou en pause : la carte reste lisible, le panier d'une table
   * se remplit, mais rien ne part. `null` : les commandes sont prises.
   */
  closed: Closed | null;
  /** Ce que dit le bandeau de la page, dans les deux langues. */
  notice: { fr: string; en: string } | null;
}

export function publicView(establishment: Establishment, atTable: boolean, delays: Delays = EXPIRY): PublicView {
  const now = Date.now();
  const state = subscriptionState(establishment.subscription, now, delays);
  const online = establishment.published && !establishment.deletedAt && isPageOnline(state);
  if (!online || state === "limited") return { online, ordering: "none", reviews: false, closed: null, notice: null };

  const dineIn = atTable && hasFeature(establishment.subscription, "dineInOrders", now, delays);
  const closed = closedNow(establishment, now);
  return {
    online,
    // À table, le panier reste ouvert pendant la fermeture : on choisit en attendant, et l'envoi est refusé.
    // Une commande WhatsApp, elle, partirait quand même : on ne la propose pas.
    ordering: dineIn ? "table" : establishment.whatsapp && !closed ? "whatsapp" : "none",
    reviews: hasFeature(establishment.subscription, "reviews", now, delays),
    closed,
    notice: closed ? { fr: closedText(closed, now, "fr"), en: closedText(closed, now, "en") } : null,
  };
}
