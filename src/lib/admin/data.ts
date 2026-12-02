import "server-only";

import { unstable_cache } from "next/cache";
import { panelState, type PanelState } from "@/lib/billing/panel";
import { dayKey } from "@/lib/db/core";
import { listAllEstablishments } from "@/lib/db/establishments";
import { activityOf, bareTablesOf, keepDays, openOrdersOf, platformDays, type Activity } from "@/lib/db/platform";
import type { Establishment, OrderStatus, PlatformDay } from "@/lib/db/types";
import { getFounder, listTeam } from "@/lib/db/team";
import { listUsers } from "@/lib/db/users";
import { getCatalog } from "@/lib/settings/load";

/* Ce que les pages d'administration calculent à partir de la base. Les lectures chères sont gardées quelques minutes. */

const DAY = 24 * 60 * 60 * 1000;
const MAX_ROWS = 2000;

export interface Row {
  establishment: Establishment;
  panel: PanelState;
}

export interface Rows {
  /** Les vrais clients : ni test, ni corbeille. */
  clients: Row[];
  tests: Row[];
  trashed: Row[];
}

export async function loadRows(): Promise<Rows> {
  const [all, catalog] = await Promise.all([listAllEstablishments(MAX_ROWS), getCatalog()]);
  const rows = all.map((establishment) => ({ establishment, panel: panelState(establishment, catalog) }));
  return {
    clients: rows.filter(({ establishment }) => !establishment.test && !establishment.deletedAt),
    tests: rows.filter(({ establishment }) => establishment.test && !establishment.deletedAt),
    trashed: rows.filter(({ establishment }) => establishment.deletedAt),
  };
}

/** L'activité de chacun, relue toutes les quinze minutes au plus. */
export async function activities(rows: Row[]): Promise<Record<string, Activity>> {
  const read = unstable_cache((id: string) => activityOf(id), ["admin-activity"], { revalidate: 900 });
  return Object.fromEntries(await Promise.all(rows.map(async ({ establishment }) => [establishment.id, await read(establishment.id)] as const)));
}

/** Les journées, tous établissements réunis. Aujourd'hui est relu toutes les cinq minutes. */
export async function loadDays(rows: Row[], count: number): Promise<PlatformDay[]> {
  const ids = rows.map(({ establishment }) => establishment.id);
  const read = unstable_cache(
    async () => {
      const { days, settled } = await platformDays(ids, count);
      if (settled.length > 0) await keepDays(settled).catch(() => undefined);
      return days;
    },
    ["admin-days", String(count), String(ids.length), dayKey(Date.now())],
    { revalidate: 300 },
  );
  return read();
}

/* ——— Ce qui demande une action ——— */

/** Les codes de table existent depuis ce jour : avant, les tables n'en ont pas. */
const CODES_SINCE = Date.UTC(2026, 10, 30);
const ASLEEP_DAYS = 7;
const STUCK_MS = DAY;

export interface Todo {
  /** Inscrits sans établissement, ou bloqués au milieu de la création, depuis plus d'un jour. */
  stuck: { id: string; name: string; step: number | null; since: number }[];
  withoutEstablishment: { id: string; name: string; phone: string; since: number }[];
  /** En ligne, mais sans un seul scan depuis une semaine. */
  asleep: { id: string; name: string; everScanned: boolean }[];
  /** Des tables sans code : elles ne reçoivent pas de commande. */
  unprotected: { id: string; name: string; count: number }[];
}

export async function loadTodo({ clients }: Rows): Promise<Todo> {
  const now = Date.now();
  const online = clients.filter(({ establishment, panel }) => establishment.published && (panel.state === "trial" || panel.state === "active" || panel.state === "grace"));
  const old = clients.filter(({ establishment }) => establishment.createdAt < CODES_SINCE);
  // La liste des comptes est longue, et l'accueil se rafraîchit souvent : elle n'est relue que toutes les cinq minutes.
  const accounts = unstable_cache(() => listUsers(500), ["admin-users"], { revalidate: 300 });
  const [seen, bare, users, founder, team] = await Promise.all([
    activities(online),
    Promise.all(old.map(async ({ establishment }) => ({ id: establishment.id, name: establishment.name, count: await bareTablesOf(establishment.id) }))),
    accounts(),
    getFounder(),
    listTeam(),
  ]);
  // Le fondateur et ses collaborateurs n'ont pas de restaurant à créer.
  const staff = new Set([founder?.userId, ...team.map((member) => member.userId)]);
  const lastWeek = dayKey(now - ASLEEP_DAYS * DAY);
  return {
    stuck: clients
      .filter(({ establishment, panel }) => panel.state === "none" && now - establishment.createdAt > STUCK_MS)
      .map(({ establishment }) => ({ id: establishment.id, name: establishment.name, step: establishment.setupStep, since: establishment.createdAt })),
    withoutEstablishment: users
      .filter((user) => user.establishmentIds.length === 0 && !user.blocked && !staff.has(user.id) && now - user.createdAt > STUCK_MS)
      .map((user) => ({ id: user.id, name: `${user.firstName} ${user.lastName}`.trim() || user.email, phone: user.phone, since: user.createdAt })),
    asleep: online
      .filter(({ establishment }) => now - establishment.createdAt > ASLEEP_DAYS * DAY && (seen[establishment.id]?.lastDay ?? "") < lastWeek)
      .map(({ establishment }) => ({ id: establishment.id, name: establishment.name, everScanned: Boolean(seen[establishment.id]?.firstDay) })),
    unprotected: bare.filter((entry) => entry.count > 0),
  };
}

/* ——— En direct ——— */

export const LATE_MS = 5 * 60 * 1000;

export interface LiveOrder {
  id: string;
  establishmentId: string;
  establishmentName: string;
  tableLabel: string;
  status: OrderStatus;
  total: number;
  createdAt: number;
  late: boolean;
}

/** Les commandes en cours, chez tous ceux qui ont commandé depuis deux jours. */
export async function loadLive({ clients }: Rows): Promise<LiveOrder[]> {
  const now = Date.now();
  const seen = await activities(clients.filter(({ panel }) => panel.features.dineInOrders));
  const awake = clients.filter(({ establishment }) => (seen[establishment.id]?.lastDay ?? "") >= dayKey(now - 2 * DAY));
  const found = await Promise.all(
    awake.map(async ({ establishment }) =>
      (await openOrdersOf(establishment.id, now - 6 * 60 * 60 * 1000)).map((order) => ({
        ...order,
        establishmentId: establishment.id,
        establishmentName: establishment.name,
        late: order.status === "new" && now - order.createdAt > LATE_MS,
      })),
    ),
  );
  return found.flat().sort((a, b) => Number(b.late) - Number(a.late) || b.createdAt - a.createdAt);
}

/* ——— L'argent attendu ——— */

export interface Money {
  /** Ce que les abonnements payés rapportent par mois. */
  monthly: number;
  /** Ce qui arrive à échéance avant la fin du mois. */
  dueThisMonth: { row: Row; end: number }[];
  /** Ceux qui ont déjà payé, et dont la période est finie. */
  late: { row: Row; end: number }[];
}

export function moneyOf({ clients }: Pick<Rows, "clients">, now: number): Money {
  const paying = clients.filter(({ establishment }) => establishment.subscription?.periodEndsAt && !establishment.subscription.offered);
  const date = new Date(now);
  const monthEnd = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
  const withEnd = paying.map((row) => ({ row, end: row.establishment.subscription!.periodEndsAt! }));
  return {
    monthly: paying.filter(({ panel }) => panel.state === "active" || panel.state === "grace").reduce((sum, { panel }) => sum + (panel.plan?.monthlyPrice ?? 0), 0),
    dueThisMonth: withEnd.filter(({ end }) => end >= now && end < monthEnd).sort((a, b) => a.end - b.end),
    late: withEnd.filter(({ end, row }) => end < now && row.panel.state !== "suspended").sort((a, b) => a.end - b.end),
  };
}

/** La page a été demandée à cet instant : lu une fois, hors du rendu. */
export const now = () => Date.now();
