import type { Draft, Guest, Order, OrderLine, Tab } from "@/lib/db/types";
import { MAX_LINES, MAX_QUANTITY, type CartEntry } from "./rules";

/*
 * Les règles d'une addition et de son panier partagé (ARCHITECTURE.md §9,
 * REPONSES.md M.8). Rien ici ne touche à la base ni à l'écran : le serveur et le
 * téléphone lisent les mêmes règles.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** La clé des plats qui sont à tout le monde : « à partager ». */
export const SHARED = "all";
/** Dans un message : la personne qui tient ce téléphone, avant même que le serveur lui ait donné une clé. */
export const ME = "me";

/** Sans geste pendant ce temps, une addition commandée n'est plus proposée aux clients qui arrivent. */
export const TAB_IDLE_MS = 4 * HOUR;
/** Pareil pour un panier jamais envoyé : ceux qui l'ont commencé sont sans doute partis. */
export const DRAFT_IDLE_MS = 30 * MINUTE;
/** Un téléphone de l'addition peut encore la reprendre pendant ce temps. */
export const COMEBACK_MS = 12 * HOUR;
/** « Payée », touchée par erreur, se défait pendant ce temps. */
export const REOPEN_MS = 15 * MINUTE;
/** Quelqu'un dont le dernier geste est plus récent est en train de choisir. */
export const BUSY_MS = 15_000;
/** Quelqu'un qui n'a rien pris depuis plus longtemps ne prendra sans doute rien : on ne l'attend pas. */
export const READING_MS = 10 * MINUTE;

export const MAX_GUESTS = 30;
export const MAX_FRIENDS = 10;
export const MAX_NAME = 24;
export const MAX_NOTE = 200;

/** Une addition est-elle encore vivante pour les clients de la table ? */
export function isAlive(tab: Pick<Tab, "status" | "touchedAt" | "orderedAt">, now: number): boolean {
  return tab.status === "open" && now - tab.touchedAt < (tab.orderedAt === null ? DRAFT_IDLE_MS : TAB_IDLE_MS);
}

/** Personne n'y a encore touché : c'est la table telle qu'on la trouve en s'asseyant. */
export function isBlank(tab: Pick<Tab, "guests" | "draft" | "orderedAt">): boolean {
  return tab.orderedAt === null && Object.keys(tab.guests).length === 0 && draftLines(tab.draft).length === 0;
}

/** Les personnes, dans l'ordre où elles sont arrivées. */
export function ranked(tab: Pick<Tab, "guests">): [key: string, guest: Guest][] {
  return Object.entries(tab.guests).sort(([, a], [, b]) => a.rank - b.rank);
}

/** La personne qui tient ce téléphone, si elle est de cette addition. */
export function guestOf(tab: Pick<Tab, "guests">, device: string): string | null {
  return Object.entries(tab.guests).find(([, guest]) => guest.device === device && !guest.friend)?.[0] ?? null;
}

/** Elle, et les amis sans téléphone pour qui elle choisit. */
export function guestsOf(tab: Pick<Tab, "guests">, device: string): string[] {
  return ranked(tab)
    .filter(([, guest]) => guest.device === device)
    .map(([key]) => key);
}

/** Le rang de la prochaine personne : personne ne reprend le numéro de quelqu'un qui est parti. */
export function nextRank(tab: Pick<Tab, "guests">): number {
  return Math.max(0, ...Object.values(tab.guests).map((guest) => guest.rank)) + 1;
}

/** Comment nommer quelqu'un : son prénom, ou « Personne 2 ». */
export function guestName(
  tab: Pick<Tab, "guests">,
  key: string,
  words: { person: (rank: number) => string; shared: string },
): string {
  const guest = tab.guests[key];
  return guest ? guest.name || words.person(guest.rank) : words.shared;
}

/* ——— Le panier ——— */

/** Le panier, ligne par ligne. */
export function draftLines(draft: Draft): Required<CartEntry>[] {
  return Object.entries(draft).flatMap(([who, items]) =>
    Object.entries(items)
      .filter(([, quantity]) => quantity > 0)
      .map(([itemId, quantity]) => ({ who, itemId, quantity })),
  );
}

/** Ce qu'un téléphone change au panier. Toujours une valeur finale, jamais « un de plus » : répété, le changement ne compte qu'une fois. */
export type TabChange =
  | { kind: "line"; who: string; itemId: string; quantity: number }
  | { kind: "note"; text: string }
  | { kind: "name"; who: string; name: string }
  | { kind: "friend"; who: string; name: string };

/** La clé d'une personne : six lettres ou chiffres. Le téléphone la choisit pour un ami, sans attendre le serveur. */
export const GUEST_KEY = /^[a-z0-9]{6}$/;

/** Un prénom : une ligne, sans espaces en trop. */
export function cleanName(name: string): string {
  return name
    .replace(/[\p{C}\s]+/gu, " ")
    .trim()
    .slice(0, MAX_NAME)
    .trim();
}

/** Les parties d'une addition qu'un téléphone peut changer. */
type Open = Pick<Tab, "guests" | "draft" | "notes">;

/** Applique les changements d'un téléphone. Ce qui n'a pas de sens est ignoré : un vieux téléphone ne bloque personne. */
export function applyChanges(tab: Open, me: string, changes: TabChange[], now: number): Open {
  const guests = { ...tab.guests };
  const draft: Draft = Object.fromEntries(Object.entries(tab.draft).map(([who, items]) => [who, { ...items }]));
  const notes = { ...tab.notes };
  const { device } = guests[me];
  const mine = (who: string) => guests[who]?.device === device;
  const keyOf = (who: string) => (who === ME ? me : who);

  for (const change of changes) {
    if (change.kind === "line") {
      const who = keyOf(change.who);
      if (who !== SHARED && !guests[who]) continue;
      const items = { ...draft[who] };
      const quantity = Math.max(0, Math.min(MAX_QUANTITY, Math.trunc(change.quantity)));
      const isNew = !(change.itemId in items);
      if (quantity === 0) delete items[change.itemId];
      else if (!isNew || draftLines(draft).length < MAX_LINES) items[change.itemId] = quantity;
      if (Object.keys(items).length > 0) draft[who] = items;
      else delete draft[who];
    } else if (change.kind === "note") {
      const text = change.text.trim().slice(0, MAX_NOTE);
      if (text) notes[me] = text;
      else delete notes[me];
    } else if (change.kind === "name") {
      const who = keyOf(change.who);
      if (mine(who)) guests[who] = { ...guests[who], name: cleanName(change.name) };
    } else if (
      GUEST_KEY.test(change.who) &&
      !guests[change.who] &&
      Object.keys(guests).length < MAX_GUESTS &&
      guestsOf({ guests }, device).length <= MAX_FRIENDS
    ) {
      guests[change.who] = { rank: nextRank({ guests }), name: cleanName(change.name), device, friend: true, touchedAt: now };
    }
  }
  guests[me] = { ...guests[me], touchedAt: now };
  return { guests, draft, notes };
}

/** Une commande annulée ou refusée revient dans le panier : on corrige et on renvoie, sans tout retaper. */
export function giveBack(tab: Open, order: Pick<Order, "lines" | "notes">): Pick<Open, "draft" | "notes"> {
  const draft: Draft = Object.fromEntries(Object.entries(tab.draft).map(([who, items]) => [who, { ...items }]));
  for (const line of order.lines) {
    const who = line.who && tab.guests[line.who] ? line.who : SHARED;
    const items = (draft[who] ??= {});
    items[line.itemId] = Math.min(MAX_QUANTITY, (items[line.itemId] ?? 0) + line.quantity);
  }
  const notes = { ...tab.notes };
  for (const { who, text } of order.notes ?? []) if (tab.guests[who]) notes[who] ??= text;
  return { draft, notes };
}

/** Les autres téléphones de la table qui n'ont pas fini : ils choisissent à l'instant, ou n'ont encore rien pris. */
export function stillChoosing(tab: Tab, device: string, now: number): { key: string; busy: boolean }[] {
  const lines = draftLines(tab.draft);
  return ranked(tab)
    .filter(([, guest]) => !guest.friend && guest.device !== device)
    .map(([key, guest]) => {
      const theirs = new Set(guestsOf(tab, guest.device));
      const chose = lines.some((line) => theirs.has(line.who));
      const idle = now - guest.touchedAt;
      // Au deuxième envoi, ne rien prendre est normal : seul compte celui qui choisit à l'instant.
      const empty = tab.orderedAt === null && !chose && !tab.draft[SHARED] && idle < READING_MS;
      return { key, busy: chose && idle < BUSY_MS, empty };
    })
    .filter((guest) => guest.busy || guest.empty)
    .map(({ key, busy }) => ({ key, busy }));
}

/* ——— L'addition ——— */

const SUFFIXES = ["", " bis", " ter"];

/** Le nom d'une addition qui s'ouvre : « Table 4 », puis « Table 4 bis » s'il y en a déjà une. */
export function freeLabel(label: string, taken: string[]): string {
  for (let index = 0; ; index += 1) {
    const candidate = `${label}${SUFFIXES[index] ?? ` (${index + 1})`}`;
    if (!taken.includes(candidate)) return candidate;
  }
}

/** Une commande refusée ou annulée ne se paie pas. */
export function isDue(order: Pick<Order, "status">): boolean {
  return order.status !== "rejected" && order.status !== "cancelled";
}

export const sumOf = (lines: Pick<OrderLine, "price" | "quantity">[]) => lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
export const dishesOf = (lines: Pick<OrderLine, "quantity">[]) => lines.reduce((sum, line) => sum + line.quantity, 0);

/** La part de chacun : ses plats, plus sa part de ce qui est à partager. La somme fait exactement le total. */
export function shares(tab: Pick<Tab, "guests">, orders: Pick<Order, "status" | "lines">[]): { key: string; sum: number }[] {
  const people = ranked(tab).map(([key]) => key);
  const lines = orders.filter(isDue).flatMap((order) => order.lines);
  const common = sumOf(lines.filter((line) => !line.who || !tab.guests[line.who]));
  const each = people.length > 0 ? Math.floor(common / people.length) : 0;
  return people.map((key, index) => ({
    key,
    sum: sumOf(lines.filter((line) => line.who === key)) + each + (index < common - each * people.length ? 1 : 0),
  }));
}

/** En parts égales : on arrondit au-dessus, pour que le compte y soit. */
export function equalShare(total: number, people: number): number {
  return Math.ceil(total / Math.max(1, people));
}

/** Les lignes d'une commande, un article par ligne, et pour qui : ce que lit la cuisine. */
export function groupLines(lines: OrderLine[]): { itemId: string; name: string; quantity: number; price: number; who: string[]; added: boolean }[] {
  const groups = new Map<string, { itemId: string; name: string; quantity: number; price: number; who: string[]; added: boolean }>();
  for (const line of lines) {
    const key = `${line.itemId}/${line.price}/${line.added ? 1 : 0}`;
    const group = groups.get(key) ?? { itemId: line.itemId, name: line.name, quantity: 0, price: line.price, who: [], added: line.added === true };
    group.quantity += line.quantity;
    if (line.who && !group.who.includes(line.who)) group.who.push(line.who);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** Les lignes d'une addition, un article par ligne : ce que lit le client. Ce qui a été ajouté après coup n'y est plus à part. */
export function mergeLines(lines: OrderLine[]): ReturnType<typeof groupLines> {
  return groupLines(lines.map((line) => ({ ...line, added: undefined })));
}

/** Ce qu'on montre d'une addition à quelqu'un qui n'en fait pas (encore) partie : de quoi reconnaître ses amis, et rien d'autre. */
export interface TabHint {
  id: string;
  names: string[];
  people: number;
  dishes: number;
}

export function hintOf(tab: Tab): TabHint {
  const people = ranked(tab);
  return { id: tab.id, names: people.map(([, guest]) => guest.name).filter(Boolean), people: people.length, dishes: tab.dishes };
}
