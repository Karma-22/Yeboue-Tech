import type { PanelState } from "@/lib/billing/panel";
import type { Establishment, UserProfile } from "@/lib/db/types";

/* Les statistiques de l'administration. Pur : il se teste. */

const DAY = 24 * 60 * 60 * 1000;
const WEEK = 7 * DAY;

/** Le lundi de la semaine de cet instant, à minuit (heure universelle, celle d'Abidjan). */
export function mondayOf(at: number): number {
  const day = Math.floor(at / DAY);
  // Le 1er janvier 1970 était un jeudi.
  return (day - ((day + 3) % 7)) * DAY;
}

export interface Week {
  /** `aaaa-mm-jj` du lundi. */
  key: string;
  label: string;
  value: number;
}

/** Combien d'instants tombent dans chacune des dernières semaines, de la plus ancienne à celle-ci. */
export function byWeek(moments: number[], now: number, weeks: number): Week[] {
  const last = mondayOf(now);
  return Array.from({ length: weeks }, (_, index) => {
    const start = last - (weeks - 1 - index) * WEEK;
    const key = new Date(start).toISOString().slice(0, 10);
    const [, month, day] = key.split("-");
    return { key, label: `sem. du ${day}/${month}`, value: moments.filter((at) => at >= start && at < start + WEEK).length };
  });
}

export interface Step {
  label: string;
  count: number;
}

/**
 * Où les gens s'arrêtent. Chaque étape ne compte que ceux qui ont passé la
 * précédente : le nombre ne peut que baisser, et l'écart dit où l'on perd du monde.
 */
export function funnel(
  users: Pick<UserProfile, "id">[],
  rows: { establishment: Pick<Establishment, "id" | "ownerId" | "subscription">; panel: Pick<PanelState, "state"> }[],
  seen: Record<string, { firstDay: string | null; lastOrderAt: number | null }>,
): Step[] {
  const owners = new Set(rows.map(({ establishment }) => establishment.ownerId));
  const finished = rows.filter(({ panel }) => panel.state !== "none");
  const scanned = finished.filter(({ establishment }) => seen[establishment.id]?.firstDay);
  const ordered = scanned.filter(({ establishment }) => seen[establishment.id]?.lastOrderAt);
  const paid = finished.filter(({ establishment }) => establishment.subscription?.periodEndsAt && !establishment.subscription.offered);
  return [
    { label: "Comptes créés", count: users.length },
    { label: "Ont commencé un restaurant", count: users.filter((user) => owners.has(user.id)).length },
    { label: "Restaurants terminés", count: finished.length },
    { label: "Ont été scannés", count: scanned.length },
    { label: "Ont reçu une commande", count: ordered.length },
    { label: "Paient", count: paid.length },
  ];
}

/** Les valeurs les plus fréquentes, de la plus à la moins courante. */
export function top(values: string[], limit: number): Step[] {
  const counts: Record<string, number> = {};
  for (const value of values) if (value) counts[value] = (counts[value] ?? 0) + 1;
  return Object.entries(counts)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "fr"))
    .slice(0, limit);
}
