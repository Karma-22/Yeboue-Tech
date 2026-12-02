import type { PlanId } from "@/config/plans";
import type { Subscription } from "@/lib/db/types";
import type { Catalog } from "@/lib/settings/types";

/* La « machine à remonter le temps » du mode test : chaque moment de la vie d'un abonnement. Pur : il se teste. */

const DAY = 24 * 60 * 60 * 1000;

export const TEST_STATES = [
  { id: "trial-first", label: "Essai, premier jour" },
  { id: "trial-last", label: "Essai, 2 jours avant la fin" },
  { id: "active", label: "Payé" },
  { id: "active-last", label: "Payé, 3 jours avant la fin" },
  { id: "grace", label: "Expiré depuis hier" },
  { id: "limited", label: "Commande coupée" },
  { id: "offline", label: "Page hors ligne" },
  { id: "suspended", label: "Suspendu" },
] as const;
export type TestState = (typeof TEST_STATES)[number]["id"];

/** L'abonnement qui met un établissement exactement dans cet état, à cet instant. */
export function testSubscription(state: TestState, plan: PlanId, now: number, catalog: Pick<Catalog, "trialDays" | "graceDays" | "limitedDays">): Subscription {
  const trial = (ends: number): Subscription => ({ plan, trialEndsAt: ends, periodEndsAt: null, suspended: false });
  const paid = (ends: number): Subscription => ({ plan, trialEndsAt: Math.min(now, ends) - DAY, periodEndsAt: ends, suspended: false });
  switch (state) {
    case "trial-first":
      return trial(now + catalog.trialDays * DAY);
    case "trial-last":
      return trial(now + 2 * DAY);
    case "active":
      return paid(now + 30 * DAY);
    case "active-last":
      return paid(now + 3 * DAY);
    case "grace":
      return paid(now - DAY / 2);
    case "limited":
      return paid(now - catalog.graceDays * DAY - DAY / 2);
    case "offline":
      return paid(now - (catalog.graceDays + catalog.limitedDays) * DAY - DAY / 2);
    case "suspended":
      return { ...paid(now + 30 * DAY), suspended: true };
  }
}
