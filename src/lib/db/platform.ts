import "server-only";

import { createHash } from "node:crypto";
import { FieldPath, FieldValue } from "firebase-admin/firestore";
import { assertWritable, dayKey, db, many } from "./core";
import type { AdminFile, Order, PlatformDay, SiteError, Table } from "./types";

/* Ce que l'administration regarde d'en haut : l'activité, les commandes en cours, les erreurs (ARCHITECTURE.md §6.10). */

const DAY = 24 * 60 * 60 * 1000;
const establishment = (id: string) => db().collection("establishments").doc(id);
const days = () => db().collection("platformStats");
const errors = () => db().collection("siteErrors");
const files = () => db().collection("adminFiles");

/* ——— L'activité d'un établissement ——— */

export interface Activity {
  /** Le premier jour où quelque chose s'est passé (`aaaa-mm-jj`), ou `null`. */
  firstDay: string | null;
  /** Le dernier, s'il a moins de quinze jours : au-delà, c'est `null`. */
  lastDay: string | null;
  lastOrderAt: number | null;
}

const RECENT_DAYS = 15;

/**
 * Une quinzaine de lectures par établissement au plus : à garder en cache. Firestore
 * ne sait pas lire les identifiants à l'envers : on part d'il y a quinze jours.
 */
export async function activityOf(id: string): Promise<Activity> {
  const stats = establishment(id).collection("stats");
  const [first, last, order] = await Promise.all([
    stats.orderBy(FieldPath.documentId(), "asc").limit(1).get(),
    stats.where(FieldPath.documentId(), ">=", dayKey(Date.now() - RECENT_DAYS * DAY)).get(),
    establishment(id).collection("orders").orderBy("createdAt", "desc").limit(1).get(),
  ]);
  return {
    firstDay: first.docs[0]?.id ?? null,
    lastDay: last.docs.at(-1)?.id ?? null,
    lastOrderAt: (order.docs[0]?.get("createdAt") as number | undefined) ?? null,
  };
}

/** Les commandes que personne n'a encore servies, dans cet établissement. */
export async function openOrdersOf(id: string, since: number): Promise<Pick<Order, "id" | "status" | "tableLabel" | "total" | "createdAt">[]> {
  const snapshot = await establishment(id).collection("orders").where("createdAt", ">=", since).orderBy("createdAt", "desc").limit(60).get();
  return many<Omit<Order, "id">>(snapshot)
    .filter((order) => order.status === "new" || order.status === "accepted" || order.status === "ready")
    .map(({ id: orderId, status, tableLabel, total, createdAt }) => ({ id: orderId, status, tableLabel, total, createdAt }));
}

/** Les tables sans code ne reçoivent pas de commande : combien y en a-t-il ? */
export async function bareTablesOf(id: string): Promise<number> {
  return (await establishment(id).collection("tables").get()).docs.filter((doc) => !(doc.data() as Table).code).length;
}

/* ——— Les journées, tous établissements réunis ——— */

const EMPTY = { scans: 0, orders: 0, revenue: 0, whatsappOrders: 0, active: 0 };

async function addUp(ids: string[], date: string): Promise<PlatformDay> {
  const sum: PlatformDay = { date, ...EMPTY };
  for (let start = 0; start < ids.length; start += 300) {
    const part = ids.slice(start, start + 300).map((id) => establishment(id).collection("stats").doc(date));
    for (const snapshot of await db().getAll(...part)) {
      if (!snapshot.exists) continue;
      const read = (field: string) => Number(snapshot.get(field) ?? 0);
      sum.scans += read("scans");
      sum.orders += read("orders");
      sum.revenue += read("revenue");
      sum.whatsappOrders += read("whatsappOrders");
      if (read("scans") > 0) sum.active += 1;
    }
  }
  return sum;
}

/**
 * Les `count` derniers jours, du plus ancien au plus récent. Une journée finie
 * depuis deux jours ne bouge plus : `settled` les rend pour qu'on les garde
 * (`keepDays`) et qu'on ne les additionne qu'une fois.
 */
export async function platformDays(ids: string[], count: number): Promise<{ days: PlatformDay[]; settled: PlatformDay[] }> {
  const now = Date.now();
  const keys = Array.from({ length: count }, (_, index) => dayKey(now - (count - 1 - index) * DAY));
  const kept = await db().getAll(...keys.map((key) => days().doc(key)));
  const settled = dayKey(now - 2 * DAY);
  const result: PlatformDay[] = [];
  const toKeep: PlatformDay[] = [];
  for (const [index, key] of keys.entries()) {
    if (kept[index].exists) {
      result.push({ date: key, ...EMPTY, ...(kept[index].data() as Partial<PlatformDay>) });
      continue;
    }
    const day = await addUp(ids, key);
    result.push(day);
    if (key < settled) toKeep.push(day);
  }
  return { days: result, settled: toKeep };
}

export async function keepDays(list: PlatformDay[]): Promise<void> {
  await assertWritable();
  const batch = db().batch();
  list.forEach(({ date, ...data }) => batch.set(days().doc(date), data));
  await batch.commit();
}

/* ——— Ce que seule l'administration sait d'un établissement ——— */

const BLANK_FILE: AdminFile = { note: "", tags: [], handover: null };

export async function getAdminFile(id: string): Promise<AdminFile> {
  return { ...BLANK_FILE, ...((await files().doc(id).get()).data() as Partial<AdminFile> | undefined) };
}

export async function listAdminFiles(): Promise<Record<string, AdminFile>> {
  const snapshot = await files().limit(1000).get();
  return Object.fromEntries(snapshot.docs.map((doc) => [doc.id, { ...BLANK_FILE, ...(doc.data() as Partial<AdminFile>) }]));
}

export async function saveAdminFile(id: string, patch: Partial<AdminFile>): Promise<void> {
  await assertWritable();
  await files().doc(id).set(patch, { merge: true });
}

/* ——— Les photos ——— */

const counters = () => db().collection("settings").doc("counters");

export interface PhotoUsage {
  /** Les photos ajoutées ce mois-ci. */
  thisMonth: number;
  /** Ce que pèsent toutes les photos ajoutées depuis le début, en octets. */
  bytes: number;
}

/** Une photo de plus (ses deux tailles) : pour voir venir les limites gratuites de Vercel. */
export async function notePhotoUpload(bytes: number): Promise<void> {
  await assertWritable();
  const month = new Date().toISOString().slice(0, 7);
  await counters().set({ photos: { [month]: FieldValue.increment(1), bytes: FieldValue.increment(bytes) } }, { merge: true });
}

export async function getPhotoUsage(): Promise<PhotoUsage> {
  const photos = ((await counters().get()).data()?.photos ?? {}) as Record<string, number>;
  return { thisMonth: photos[new Date().toISOString().slice(0, 7)] ?? 0, bytes: photos.bytes ?? 0 };
}

/* ——— Les erreurs du site ——— */

const MAX_ERRORS = 200;
/** La même erreur, répétée sans cesse, n'écrit pas sans cesse : une panne ne doit pas épuiser le quota de la base. */
const ERROR_EVERY_MS = 5_000;
const noted = new Map<string, number>();

/** Les mêmes erreurs se comptent ensemble, sous l'empreinte de leur message et de leur page. */
export async function recordError(input: Pick<SiteError, "message" | "path" | "side">): Promise<void> {
  await assertWritable();
  const id = createHash("sha256").update(`${input.side}|${input.path}|${input.message}`).digest("hex").slice(0, 32);
  const ref = errors().doc(id);
  const now = Date.now();
  if (now - (noted.get(id) ?? 0) < ERROR_EVERY_MS) return;
  if (noted.size > 500) noted.clear();
  noted.set(id, now);
  const known = await ref.get();
  if (known.exists) {
    await ref.update({ count: FieldValue.increment(1), lastAt: now });
    return;
  }
  // Au-delà, c'est une panne générale ou un abus : la liste ne grossit pas sans fin.
  if ((await errors().count().get()).data().count >= MAX_ERRORS) return;
  await ref.set({ ...input, count: 1, firstAt: now, lastAt: now });
}

export async function listErrors(limit = 30): Promise<SiteError[]> {
  return many<Omit<SiteError, "id">>(await errors().orderBy("lastAt", "desc").limit(limit).get());
}

export async function clearErrors(): Promise<number> {
  await assertWritable();
  const found = await errors().limit(400).get();
  const batch = db().batch();
  found.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
  return found.size;
}
