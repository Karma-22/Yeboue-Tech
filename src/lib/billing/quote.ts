import type { PlanId } from "@/config/plans";
import type { Promo } from "@/lib/db/types";
import type { Catalog } from "@/lib/settings/types";

/* Le prix à payer : l'offre, la durée, la remise sur plusieurs mois, le code promo. Pur : il se teste. */

export const DURATIONS = [1, 3, 6, 12] as const;

export interface Quote {
  /** Le prix sans remise. */
  list: number;
  /** Ce qui est retiré, en francs. */
  off: number;
  total: number;
  /** Le pourcentage retiré en tout. */
  percent: number;
}

/** La remise de la durée : celle du plus grand palier atteint. */
export function durationDiscount(discounts: Catalog["discounts"], months: number): number {
  if (months >= 12) return discounts.m12;
  if (months >= 6) return discounts.m6;
  return months >= 3 ? discounts.m3 : 0;
}

/**
 * Le code promo s'applique sur le prix déjà remisé, et non sur le prix plein :
 * 20 % puis 10 % font 28 %, jamais 30 %. Arrondi au multiple de 5 F inférieur :
 * c'est la plus petite pièce.
 */
export function quote(catalog: Catalog, plan: PlanId, months: number, promo?: Pick<Promo, "percent"> | null): Quote {
  const list = catalog.plans[plan].monthlyPrice * months;
  const afterDuration = list * (1 - durationDiscount(catalog.discounts, months) / 100);
  const afterPromo = afterDuration * (1 - (promo?.percent ?? 0) / 100);
  const total = Math.max(0, Math.floor(Math.round(afterPromo) / 5) * 5);
  return { list, off: list - total, total, percent: list === 0 ? 0 : Math.round(((list - total) / list) * 100) };
}

export type PromoProblem = "unknown" | "inactive" | "expired" | "used-up";

/** Ce qui empêche d'utiliser un code, ou `null` s'il marche. */
export function promoProblem(promo: Promo | null, now: number): PromoProblem | null {
  if (!promo) return "unknown";
  if (!promo.active) return "inactive";
  if (promo.endsAt !== null && promo.endsAt < now) return "expired";
  return promo.uses >= promo.maxUses ? "used-up" : null;
}

export const PROMO_PROBLEMS: Record<PromoProblem, string> = {
  unknown: "Ce code n'existe pas.",
  inactive: "Ce code n'est plus valable.",
  expired: "Ce code a expiré.",
  "used-up": "Ce code a déjà été utilisé autant de fois que prévu.",
};
