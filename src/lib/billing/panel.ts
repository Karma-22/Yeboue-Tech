import { FEATURES, type Feature, type Plan } from "@/config/plans";
import type { Establishment } from "@/lib/db/types";
import { DEFAULT_CATALOG, type Catalog } from "@/lib/settings/types";
import { canEdit, currentPlan, daysLeft, hasFeature, subscriptionState, type SubscriptionState } from "./subscription";

/** Ce que le tableau de bord doit savoir de l'abonnement d'un établissement, à cet instant. */
export interface PanelState {
  state: SubscriptionState;
  /** Jours avant la prochaine échéance. */
  daysLeft: number;
  /** Le gérant peut encore modifier son établissement. */
  editable: boolean;
  /** L'offre choisie : celle qu'il paie, ou qu'il paiera. */
  plan: Plan | null;
  /** Le nombre de personnes dans l'équipe, à cet instant : pendant l'essai, celui de l'offre complète. */
  maxMembers: number;
  features: Record<Feature, boolean>;
}

export function panelState(establishment: Pick<Establishment, "subscription">, catalog: Catalog = DEFAULT_CATALOG): PanelState {
  const now = Date.now();
  const { subscription } = establishment;
  const state = subscriptionState(subscription, now, catalog);
  return {
    state,
    daysLeft: subscription ? daysLeft(subscription, now) : 0,
    editable: canEdit(state),
    plan: subscription ? catalog.plans[subscription.plan] : null,
    maxMembers: catalog.plans[subscription ? currentPlan(subscription) : "menu"].maxMembers,
    features: Object.fromEntries(FEATURES.map((feature) => [feature, hasFeature(subscription, feature, now, catalog)])) as Record<
      Feature,
      boolean
    >,
  };
}

export const STATE_LABELS: Record<SubscriptionState, string> = {
  none: "Création en cours",
  trial: "Essai gratuit",
  active: "Abonnement actif",
  grace: "Abonnement expiré",
  limited: "Commande coupée",
  offline: "Hors ligne",
  suspended: "Suspendu",
};
