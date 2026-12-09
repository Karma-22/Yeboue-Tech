import "server-only";

import { randomUUID } from "node:crypto";
import { FieldValue, type DocumentReference, type Transaction } from "firebase-admin/firestore";
import { buildOrderLines, MAX_LINES, type CartError } from "@/lib/orders/rules";
import {
  applyChanges,
  COMEBACK_MS,
  dishesOf,
  draftLines,
  freeLabel,
  guestOf,
  guestsOf,
  hintOf,
  isAlive,
  isBlank,
  MAX_GUESTS,
  nextRank,
  ranked,
  REOPEN_MS,
  SHARED,
  type TabChange,
  type TabHint,
} from "@/lib/orders/tab";
import { newTableCode } from "@/lib/orders/table-code";
import { assertWritable, dayKey, db, isDocId, many, one } from "./core";
import type { Guest, GuestNote, Item, Order, OrderLine, Tab, Table } from "./types";

/*
 * Les additions : le panier partagé d'une table, puis ses commandes
 * (ARCHITECTURE.md §5 et §9). Tout se fait dans des transactions : à une table,
 * plusieurs téléphones touchent à la même addition au même instant.
 */

const establishment = (id: string) => db().collection("establishments").doc(id);
const tabs = (establishmentId: string) => establishment(establishmentId).collection("tabs");
const orders = (establishmentId: string) => establishment(establishmentId).collection("orders");

type TabData = Omit<Tab, "id">;
type OrderData = Omit<Order, "id">;

/** Une table, dans un établissement. */
export interface Seat {
  establishmentId: string;
  tableId: string;
  tableLabel: string;
}

const isPresent = <T>(value: T | null): value is T => value !== null;
const newGuest = (rank: number, device: string, now: number): Guest => ({ rank, name: "", device, friend: false, touchedAt: now });

/** Les additions ouvertes à une table. `null` si la table n'existe plus. */
async function tabsAt(transaction: Transaction, { establishmentId, tableId }: Pick<Seat, "establishmentId" | "tableId">) {
  const ref = establishment(establishmentId).collection("tables").doc(tableId);
  const snapshot = await transaction.get(ref);
  if (!snapshot.exists) return null;
  const ids = (snapshot.data() as Table).openTabs ?? [];
  const found = ids.length > 0 ? await transaction.getAll(...ids.map((id) => tabs(establishmentId).doc(id))) : [];
  return { ref, tabs: found.map((entry) => one<TabData>(entry)).filter(isPresent).filter((tab) => tab.status === "open") };
}

interface At {
  ref: DocumentReference;
  tabs: Tab[];
}

/** Le nom qu'une addition peut prendre à cette table : celui que les autres n'ont pas. */
function labelAt(seat: Seat, at: At, now: number, except?: string): string {
  const others = at.tabs.filter((tab) => tab.id !== except && isAlive(tab, now) && !isBlank(tab));
  return freeLabel(seat.tableLabel, others.map((tab) => tab.label));
}

/** Ouvre une addition à une table, et oublie celles qui n'intéressent plus personne. */
function openTab(transaction: Transaction, seat: Seat, at: At, now: number, start: Partial<TabData>): Tab {
  const id = randomUUID();
  const data: TabData = {
    establishmentId: seat.establishmentId,
    tableId: seat.tableId,
    label: labelAt(seat, at, now),
    status: "open",
    guests: {},
    draft: {},
    notes: {},
    orders: [],
    requests: [],
    total: 0,
    dishes: 0,
    sentBy: null,
    returned: null,
    strangers: false,
    rev: 1,
    createdAt: now,
    touchedAt: now,
    orderedAt: null,
    paidAt: null,
    ...start,
  };
  transaction.create(tabs(seat.establishmentId).doc(id), data);
  const recent = at.tabs.filter((tab) => now - tab.touchedAt < COMEBACK_MS);
  // Un vieux panier jamais envoyé n'a rien à garder ; une addition commandée, elle, attend d'être payée.
  for (const old of at.tabs) {
    if (old.orderedAt === null && !recent.includes(old)) transaction.delete(tabs(seat.establishmentId).doc(old.id));
  }
  transaction.update(at.ref, { openTabs: [...recent.map((tab) => tab.id), id] });
  return { ...data, id };
}

/* ——— Ce que font les clients ——— */

export type JoinResult =
  | { kind: "in"; tab: Tab }
  /** Quelque chose est déjà parti à cette table, ou il y a deux paniers : on demande avec qui il est. */
  | { kind: "ask"; hints: TabHint[] }
  /** La table n'existe plus. */
  | { kind: "none" };

/**
 * Un téléphone s'assoit à une table. Il regarde : il ne compte comme une personne
 * qu'à son premier geste (`saveTab`), pour que quelqu'un qui lit la carte et s'en
 * va ne laisse pas de fantôme. `choice` est sa réponse à « Êtes-vous avec eux ? » :
 * l'addition qu'il rejoint, ou « new » s'il vient d'arriver. Là, il compte aussitôt.
 */
export async function joinTab(seat: Seat, device: string, choice?: string): Promise<JoinResult> {
  await assertWritable();
  const now = Date.now();
  return db().runTransaction(async (transaction): Promise<JoinResult> => {
    const at = await tabsAt(transaction, seat);
    if (!at) return { kind: "none" };

    const enter = (tab: Tab): JoinResult => {
      const known = guestOf(tab, device) !== null;
      // Il en fait déjà partie : rien à écrire. Recharger la page ne coûte qu'une lecture.
      if (known && isAlive(tab, now)) return { kind: "in", tab };
      const guests = known ? tab.guests : { ...tab.guests, [newTableCode()]: newGuest(nextRank(tab), device, now) };
      const patch = { guests, touchedAt: now, rev: tab.rev + 1 };
      transaction.update(tabs(seat.establishmentId).doc(tab.id), patch);
      return { kind: "in", tab: { ...tab, ...patch } };
    };
    // Une table à laquelle personne n'a touché attend déjà : s'y asseoir n'écrit rien.
    const blank = at.tabs.find(isBlank);
    const hasRoom = (tab: Tab) => Object.keys(tab.guests).length < MAX_GUESTS;

    const alive = at.tabs.filter((tab) => isAlive(tab, now));
    const mine = at.tabs.filter((tab) => guestOf(tab, device) !== null);

    if (choice === "new") {
      // « Non, je viens d'arriver » : si l'addition d'avant court encore, « Payée » a sans doute été oublié.
      for (const other of alive) {
        if (other.total > 0 && !mine.includes(other)) {
          transaction.update(tabs(seat.establishmentId).doc(other.id), { strangers: true, rev: other.rev + 1 });
        }
      }
      return blank
        ? enter(blank)
        : { kind: "in", tab: openTab(transaction, seat, at, now, { guests: { [newTableCode()]: newGuest(1, device, now) } }) };
    }
    const chosen = at.tabs.find((tab) => tab.id === choice);
    if (chosen && (mine.includes(chosen) || hasRoom(chosen))) return enter(chosen);

    const current = alive.filter((tab) => mine.includes(tab)).sort((a, b) => b.touchedAt - a.touchedAt)[0];
    if (current) return enter(current);
    // Une addition refermée par le temps, mais la sienne : on lui demande s'il la continue.
    const comeback = mine.filter((tab) => tab.orderedAt !== null && now - tab.touchedAt < COMEBACK_MS);
    const candidates = at.tabs.filter((tab) => !isBlank(tab) && (alive.includes(tab) || comeback.includes(tab)));
    if (candidates.length === 0) return { kind: "in", tab: blank ?? openTab(transaction, seat, at, now, {}) };
    // Le cas de tous les jours : on s'assoit ensemble, rien n'est encore parti. Aucune question.
    if (candidates.length === 1 && alive.includes(candidates[0]) && candidates[0].orderedAt === null && hasRoom(candidates[0])) {
      return { kind: "in", tab: candidates[0] };
    }
    return { kind: "ask", hints: candidates.map(hintOf) };
  });
}

type Place = Pick<Seat, "establishmentId" | "tableId">;

/** L'addition telle qu'elle est, pour un téléphone de la table. Une fois la commande partie, il faut en être. */
export async function lookTab(place: Place, tabId: string, device: string): Promise<Tab | null> {
  const tab = await getTab(place.establishmentId, tabId);
  if (!tab || tab.tableId !== place.tableId) return null;
  return tab.orderedAt === null || guestOf(tab, device) !== null ? tab : null;
}

/**
 * La personne qui tient ce téléphone, ajoutée si c'est son premier geste. `null` :
 * la commande est partie sans elle, il faut d'abord dire « Oui, je suis avec eux ».
 */
function seated(tab: Tab, device: string, now: number): { tab: Tab; me: string } | null {
  const known = guestOf(tab, device);
  if (known) return { tab, me: known };
  if (tab.orderedAt !== null || Object.keys(tab.guests).length >= MAX_GUESTS) return null;
  const me = newTableCode();
  return { tab: { ...tab, guests: { ...tab.guests, [me]: newGuest(nextRank(tab), device, now) } }, me };
}

/** Un message plus ancien que le dernier reçu de ce téléphone : il a traîné en route, ce qu'il dit est périmé. */
const isLate = (tab: Pick<Tab, "guests">, me: string, seq: number) => seq <= (tab.guests[me].seq ?? 0);

/** Retient le numéro du message. */
const heard = <T extends Pick<Tab, "guests">>(tab: T, me: string, seq: number): T => ({
  ...tab,
  guests: { ...tab.guests, [me]: { ...tab.guests[me], seq } },
});

/**
 * Enregistre ce qu'un téléphone a changé au panier ; son premier geste en fait
 * une personne. `null` : il n'est pas de cette addition, ou elle est payée.
 */
export async function saveTab(
  place: Place,
  tabId: string,
  device: string,
  seq: number,
  changes: TabChange[],
): Promise<Tab | null> {
  await assertWritable();
  const now = Date.now();
  const ref = tabs(place.establishmentId).doc(tabId);
  return db().runTransaction(async (transaction) => {
    const before = one<TabData>(await transaction.get(ref));
    if (!before || before.status !== "open" || before.tableId !== place.tableId) return null;
    const guest = seated(before, device, now);
    if (!guest) return null;
    const { tab, me } = guest;
    if (isLate(tab, me, seq)) return tab;
    const patch = { ...heard(applyChanges(tab, me, changes, now), me, seq), touchedAt: now, rev: tab.rev + 1 };
    transaction.update(ref, patch);
    return { ...tab, ...patch };
  });
}

/** « Pas avec eux ? » : ce téléphone part avec ses plats, dans une addition à lui. Seulement tant que rien n'est parti. */
export async function leaveTab(seat: Seat, tabId: string, device: string): Promise<Tab | null> {
  await assertWritable();
  const now = Date.now();
  return db().runTransaction(async (transaction) => {
    const at = await tabsAt(transaction, seat);
    const tab = at?.tabs.find((entry) => entry.id === tabId);
    if (!at || !tab || tab.orderedAt !== null || guestOf(tab, device) === null) return null;
    const mine = new Set(guestsOf(tab, device));
    if (mine.size === Object.keys(tab.guests).length) return tab;

    const split = <T>(entries: Record<string, T>, keep: boolean) =>
      Object.fromEntries(Object.entries(entries).filter(([key]) => mine.has(key) === keep));
    const moved = ranked(tab).filter(([key]) => mine.has(key));
    transaction.update(tabs(seat.establishmentId).doc(tabId), {
      guests: split(tab.guests, false),
      draft: split(tab.draft, false),
      notes: split(tab.notes, false),
      rev: tab.rev + 1,
    });
    return openTab(transaction, seat, at, now, {
      guests: Object.fromEntries(moved.map(([key, guest], index) => [key, { ...guest, rank: index + 1, touchedAt: now }])),
      draft: split(tab.draft, true),
      notes: split(tab.notes, true),
    });
  });
}

export type SendResult =
  | {
      ok: true;
      tab: Tab;
      order: Order;
      /** Les lignes ont rejoint une commande pas encore acceptée. */
      joined: boolean;
      /** Cet envoi était déjà arrivé : rien n'a été écrit deux fois. */
      repeated: boolean;
    }
  | { ok: false; problem: CartError | "gone" | "already"; itemId?: string };

/** Un panier vide, juste après un envoi : c'est que quelqu'un d'autre vient de l'envoyer. */
const JUST_SENT_MS = 2 * 60_000;

const joinNotes = (notes: GuestNote[]) => notes.map(({ text }) => text).join(" / ").slice(0, 600);

/**
 * Envoie le panier de toute la table. Les prix viennent de `items`, relus à
 * l'instant. Le panier devient une commande d'un seul tenant : répété, ou lancé
 * par deux téléphones à la fois, il ne part qu'une fois.
 */
export async function sendTab(
  seat: Seat,
  tabId: string,
  device: string,
  seq: number,
  requestId: string,
  changes: TabChange[],
  items: Pick<Item, "id" | "name" | "price" | "available">[],
): Promise<SendResult> {
  await assertWritable();
  const now = Date.now();
  const { establishmentId } = seat;
  const ref = tabs(establishmentId).doc(tabId);
  return db().runTransaction(async (transaction): Promise<SendResult> => {
    const stored = one<TabData>(await transaction.get(ref));
    const guest = stored && stored.tableId === seat.tableId ? seated(stored, device, now) : null;
    if (!guest) return { ok: false, problem: "gone" };
    const { tab: before, me } = guest;

    const lastId = before.orders.at(-1);
    const last = lastId ? one<OrderData>(await transaction.get(orders(establishmentId).doc(lastId))) : null;
    if (last && before.requests.includes(requestId)) return { ok: true, tab: before, order: last, joined: false, repeated: true };
    if (before.status !== "open") return { ok: false, problem: "gone" };

    const late = isLate(before, me, seq);
    const tab = { ...before, ...heard(applyChanges(before, me, late ? [] : changes, now), me, Math.max(seq, before.guests[me].seq ?? 0)) };
    // Un article retiré de la carte disparaît du panier sans bloquer les autres.
    const known = new Set(items.map((item) => item.id));
    const entries = draftLines(tab.draft).filter((line) => known.has(line.itemId));
    if (entries.length === 0) return { ok: false, problem: now - (before.orderedAt ?? 0) < JUST_SENT_MS ? "already" : "empty" };
    const built = buildOrderLines(entries, items);
    if ("error" in built) return { ok: false, problem: built.error, itemId: built.itemId };

    // Au premier envoi, l'addition prend sa place à la table : son nom est peut-être pris depuis.
    const at = before.orders.length === 0 ? await tabsAt(transaction, seat) : null;
    if (before.orders.length === 0 && !at) return { ok: false, problem: "gone" };
    const label = at ? labelAt(seat, at, now, tabId) : tab.label;
    if (at && !at.tabs.some((other) => other.id === tabId)) transaction.update(at.ref, { openTabs: FieldValue.arrayUnion(tabId) });

    const notes: GuestNote[] = Object.entries(tab.notes)
      .filter(([who]) => tab.guests[who])
      .map(([who, text]) => ({ who, text }));
    const joined = last !== null && last.status === "new" && last.by === "guest" && last.lines.length + built.lines.length <= MAX_LINES;
    let order: Order;
    if (joined) {
      // Personne n'a encore accepté : l'oubli rejoint la même commande.
      const all = [...(last.notes ?? []), ...notes];
      const patch = {
        lines: [...last.lines, ...built.lines.map((line): OrderLine => ({ ...line, added: true }))],
        total: last.total + built.total,
        notes: all,
        note: joinNotes(all),
        updatedAt: now,
      };
      transaction.update(orders(establishmentId).doc(last.id), patch);
      order = { ...last, ...patch };
    } else {
      const data: OrderData = {
        establishmentId,
        tableId: seat.tableId,
        tableLabel: label,
        tabId,
        by: "guest",
        sentBy: me,
        lines: built.lines,
        total: built.total,
        status: "new",
        notes,
        note: joinNotes(notes),
        rejectReason: "",
        createdAt: now,
        updatedAt: now,
      };
      transaction.create(orders(establishmentId).doc(requestId), data);
      order = { ...data, id: requestId };
    }

    const patch = {
      label,
      guests: tab.guests,
      draft: {},
      notes: {},
      orders: joined ? tab.orders : [...tab.orders, order.id],
      requests: [...tab.requests, requestId].slice(-20),
      total: tab.total + built.total,
      dishes: tab.dishes + dishesOf(built.lines),
      sentBy: me,
      returned: null,
      rev: tab.rev + 1,
      touchedAt: now,
      orderedAt: now,
    };
    transaction.update(ref, patch);
    countSale(transaction, establishmentId, now, joined ? 0 : 1, built.total);
    return { ok: true, tab: { ...tab, ...patch }, order, joined, repeated: false };
  });
}

/** Le chiffre du jour. */
function countSale(transaction: Transaction, establishmentId: string, at: number, count: number, revenue: number): void {
  transaction.set(
    establishment(establishmentId).collection("stats").doc(dayKey(at)),
    { orders: FieldValue.increment(count), revenue: FieldValue.increment(revenue) },
    { merge: true },
  );
}

/* ——— Ce que fait le personnel ——— */

export async function getTab(establishmentId: string, tabId: string): Promise<Tab | null> {
  if (!isDocId(tabId)) return null;
  return one<TabData>(await tabs(establishmentId).doc(tabId).get());
}

/** Les additions qui ne sont pas encore payées. */
export async function listOpenTabs(establishmentId: string): Promise<Tab[]> {
  return many<TabData>(await tabs(establishmentId).where("status", "==", "open").limit(500).get());
}

/** Les commandes d'une addition, de la plus ancienne à la plus récente. */
export async function getTabOrders(tab: Pick<Tab, "establishmentId" | "orders">): Promise<Order[]> {
  if (tab.orders.length === 0) return [];
  const found = await db().getAll(...tab.orders.map((id) => orders(tab.establishmentId).doc(id)));
  return found.map((entry) => one<OrderData>(entry)).filter(isPresent);
}

/**
 * Ce qui est commandé de vive voix : le serveur l'ajoute à l'addition, déjà
 * accepté. Sans `tabId`, il ouvre une addition à une table où personne n'a scanné.
 */
export async function staffOrder(
  seat: Seat,
  tabId: string | null,
  requestId: string,
  built: { lines: OrderLine[]; total: number },
): Promise<{ order: Order; tab: Tab; repeated: boolean } | null> {
  await assertWritable();
  const now = Date.now();
  const { establishmentId } = seat;
  const ref = orders(establishmentId).doc(requestId);
  return db().runTransaction(async (transaction) => {
    const [sent, asked] = await Promise.all([
      transaction.get(ref),
      tabId ? transaction.get(tabs(establishmentId).doc(tabId)) : null,
    ]);
    const existing = one<OrderData>(sent);
    const given = asked ? one<TabData>(asked) : null;
    // La réponse s'est perdue en route : ce plat est déjà sur l'addition.
    if (existing?.tabId) {
      const tab = given ?? one<TabData>(await transaction.get(tabs(establishmentId).doc(existing.tabId)));
      return tab ? { order: existing, tab, repeated: true } : null;
    }
    if (tabId && (!given || given.status !== "open" || given.tableId !== seat.tableId)) return null;
    const at = given ? null : await tabsAt(transaction, seat);
    if (!given && !at) return null;

    const lines = built.lines.map((line): OrderLine => ({ ...line, who: SHARED }));
    // Une table à laquelle personne n'a touché attend peut-être déjà : on prend celle-là.
    const host = given ?? at!.tabs.find(isBlank) ?? null;
    const label = at ? labelAt(seat, at, now, host?.id) : given!.label;
    const tab = host ?? openTab(transaction, seat, at!, now, { orderedAt: now, orders: [requestId], total: built.total, dishes: dishesOf(lines) });
    const data: OrderData = {
      establishmentId,
      tableId: seat.tableId,
      tableLabel: label,
      tabId: tab.id,
      by: "staff",
      lines,
      total: built.total,
      status: "accepted",
      note: "",
      rejectReason: "",
      createdAt: now,
      updatedAt: now,
    };
    transaction.create(ref, data);
    countSale(transaction, establishmentId, now, 1, built.total);
    const order = { ...data, id: requestId };
    if (!host) return { order, tab, repeated: false };
    const patch = {
      label,
      orders: [...host.orders, requestId],
      total: host.total + built.total,
      dishes: host.dishes + dishesOf(lines),
      rev: host.rev + 1,
      touchedAt: now,
      orderedAt: now,
    };
    transaction.update(tabs(establishmentId).doc(host.id), patch);
    return { order, tab: { ...host, ...patch }, repeated: false };
  });
}

/** « Payée » : l'addition se ferme, les prénoms s'effacent, la table redevient libre. */
export async function payTab(establishmentId: string, tabId: string): Promise<Tab | null> {
  await assertWritable();
  const now = Date.now();
  const ref = tabs(establishmentId).doc(tabId);
  return db().runTransaction(async (transaction) => {
    const tab = one<TabData>(await transaction.get(ref));
    if (!tab || tab.status !== "open") return null;
    const table = establishment(establishmentId).collection("tables").doc(tab.tableId);
    const seated = (await transaction.get(table)).exists;
    const patch = {
      status: "paid" as const,
      // Le prénom a servi à servir : il n'est plus utile à personne.
      guests: Object.fromEntries(Object.entries(tab.guests).map(([key, guest]) => [key, { ...guest, name: "" }])),
      draft: {},
      notes: {},
      returned: null,
      strangers: false,
      paidAt: now,
      rev: tab.rev + 1,
    };
    transaction.update(ref, patch);
    if (seated) transaction.update(table, { openTabs: FieldValue.arrayRemove(tabId) });
    return { ...tab, ...patch };
  });
}

/** « Payée » a été touchée par erreur. Faux s'il est trop tard. */
export async function reopenTab(establishmentId: string, tabId: string): Promise<boolean> {
  await assertWritable();
  const now = Date.now();
  const ref = tabs(establishmentId).doc(tabId);
  return db().runTransaction(async (transaction) => {
    const tab = one<TabData>(await transaction.get(ref));
    if (!tab || tab.status !== "paid" || now - (tab.paidAt ?? 0) > REOPEN_MS) return false;
    const at = await tabsAt(transaction, { establishmentId, tableId: tab.tableId });
    // De nouveaux clients ont pu s'asseoir entre-temps, et prendre son nom.
    const taken = (at?.tabs ?? []).filter((other) => isAlive(other, now) && !isBlank(other)).map((other) => other.label);
    const base = tab.label.replace(/ (bis|ter|\(\d+\))$/, "");
    const label = taken.includes(tab.label) ? freeLabel(base, taken) : tab.label;
    transaction.update(ref, { status: "open", label, paidAt: null, touchedAt: now, rev: tab.rev + 1 });
    if (at) transaction.update(at.ref, { openTabs: FieldValue.arrayUnion(tabId) });
    return true;
  });
}

/** « Pas encore » payée : la question posée au personnel disparaît. */
export async function keepTab(establishmentId: string, tabId: string): Promise<boolean> {
  await assertWritable();
  const ref = tabs(establishmentId).doc(tabId);
  return db().runTransaction(async (transaction) => {
    const tab = one<TabData>(await transaction.get(ref));
    if (!tab || tab.status !== "open") return false;
    transaction.update(ref, { strangers: false, rev: tab.rev + 1 });
    return true;
  });
}
