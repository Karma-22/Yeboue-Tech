import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { adminDb } from "@/lib/firebase/admin";
import { COMEBACK_MS, DRAFT_IDLE_MS, guestOf, isBlank, ME, REOPEN_MS, SHARED, TAB_IDLE_MS, type TabChange } from "@/lib/orders/tab";
import { dayKey } from "./core";
import { setOrderStatus } from "./orders";
import { getTab, getTabOrders, joinTab, keepTab, leaveTab, listOpenTabs, lookTab, payTab, reopenTab, saveTab, sendTab, staffOrder, type Seat } from "./tabs";
import type { Order, Tab } from "./types";

/* Le panier partagé d'une table, avec une vraie base : c'est là que se jouent les envois simultanés et les erreurs d'addition. */

const establishmentId = `additions-${Date.now().toString(36)}`;
const root = () => adminDb().collection("establishments").doc(establishmentId);
const items = [
  { id: "poisson", name: "Poisson braisé", price: 6000, available: true },
  { id: "riz", name: "Riz gras", price: 4000, available: true },
  { id: "bissap", name: "Bissap", price: 1000, available: true },
  { id: "rupture", name: "Poulet", price: 3000, available: false },
];

let number = 0;
let seat: Seat;
beforeEach(async () => {
  number += 1;
  seat = { establishmentId, tableId: `t${number}`, tableLabel: `Salle — Table ${number}` };
  await root().collection("tables").doc(seat.tableId).set({ zoneId: "z", number, label: seat.tableLabel, code: "abcdef" });
});

const openTabs = async () => ((await root().collection("tables").doc(seat.tableId).get()).data()?.openTabs ?? []) as string[];
const stats = async () => ({ orders: 0, revenue: 0, ...((await root().collection("stats").doc(dayKey(Date.now())).get()).data() ?? {}) });
/** Fait vieillir une addition : elle a été touchée pour la dernière fois il y a `ms`. */
const age = (tab: Tab, ms: number) => root().collection("tabs").doc(tab.id).update({ touchedAt: Date.now() - ms });

/** Les messages d'un téléphone sont numérotés ; ici, un compteur pour tous. */
let seq = 0;
/** Un téléphone arrive sur la page : il regarde, sans compter encore comme une personne. */
async function arrive(device: string, choice?: string): Promise<Tab> {
  const result = await joinTab(seat, device, choice);
  if (result.kind !== "in") throw new Error(`« ${device} » devait entrer : ${JSON.stringify(result)}`);
  return result.tab;
}
/** Il arrive, et fait son premier geste : il est à table. */
async function sit(device: string, choice?: string): Promise<{ tab: Tab; me: string }> {
  const tab = await arrive(device, choice);
  const known = guestOf(tab, device);
  if (known) return { tab, me: known };
  const seated = (await saveTab(seat, tab.id, device, (seq += 1), []))!;
  return { tab: seated, me: guestOf(seated, device)! };
}
const save = (tab: Pick<Tab, "id">, device: string, changes: TabChange[], at: Pick<Seat, "establishmentId" | "tableId"> = seat) =>
  saveTab(at, tab.id, device, (seq += 1), changes);
const take = (tab: Tab, device: string, who: string, itemId: string, quantity = 1) => save(tab, device, [{ kind: "line", who, itemId, quantity }]);
const send = (tab: Tab, device: string, requestId: string = randomUUID(), changes: TabChange[] = [], at: Seat = seat) =>
  sendTab(at, tab.id, device, (seq += 1), requestId, changes, items);
async function sent(tab: Tab, device: string): Promise<{ order: Order; joined: boolean; tab: Tab }> {
  const result = await send(tab, device);
  if (!result.ok) throw new Error(`l'envoi a été refusé : ${result.problem}`);
  return result;
}

describe("s'asseoir à une table", () => {
  it("regarder ne laisse pas de trace : celui qui lit la carte et s'en va n'est pas une personne", async () => {
    const looked = await arrive("tel-curieux");
    expect(isBlank(looked)).toBe(true);
    const koffi = await arrive("tel-koffi");
    expect(koffi.id).toBe(looked.id);
    // Deux scans, une seule addition vide, et pas une écriture de plus.
    expect(koffi.rev).toBe(looked.rev);
    const alone = await take(koffi, "tel-koffi", ME, "riz");
    expect(Object.values(alone!.guests)).toMatchObject([{ rank: 1, device: "tel-koffi" }]);
  });

  it("une table vide se réutilise, même des jours plus tard", async () => {
    const first = await arrive("tel-curieux");
    await age(first, 5 * COMEBACK_MS);
    const second = await arrive("tel-koffi");
    expect(second.id).toBe(first.id);
    expect(await openTabs()).toEqual([first.id]);
    const tab = (await take(second, "tel-koffi", ME, "riz"))!;
    expect(Date.now() - tab.touchedAt).toBeLessThan(60_000);
  });

  it("le premier ouvre le panier, les autres le rejoignent sans question", async () => {
    const koffi = await sit("tel-koffi");
    const awa = await sit("tel-awa");
    expect(awa.tab.id).toBe(koffi.tab.id);
    expect([awa.tab.guests[koffi.me].rank, awa.tab.guests[awa.me].rank]).toEqual([1, 2]);
    expect(await openTabs()).toEqual([koffi.tab.id]);
    expect(koffi.tab.label).toBe(seat.tableLabel);
  });

  it("quatre amis qui scannent au même instant sont dans le même panier, avec quatre numéros différents", async () => {
    const all = await Promise.all(["a", "b", "c", "d"].map((device) => sit(`tel-${device}`)));
    expect(new Set(all.map((one) => one.tab.id)).size).toBe(1);
    const tab = (await getTab(establishmentId, all[0].tab.id))!;
    expect(Object.values(tab.guests).map((guest) => guest.rank).sort()).toEqual([1, 2, 3, 4]);
    expect(await openTabs()).toHaveLength(1);
  });

  it("recharger la page ne compte pas une deuxième personne", async () => {
    const first = await sit("tel-koffi");
    const again = await arrive("tel-koffi");
    expect(guestOf(again, "tel-koffi")).toBe(first.me);
    expect(Object.keys(again.guests)).toHaveLength(1);
    expect(again.rev).toBe(first.tab.rev);
  });

  it("une fois la commande partie, un inconnu reçoit la question, et ne voit que de quoi reconnaître ses amis", async () => {
    const koffi = await sit("tel-koffi");
    await save(koffi.tab, "tel-koffi", [{ kind: "name", who: koffi.me, name: "Koffi" }, { kind: "line", who: koffi.me, itemId: "riz", quantity: 2 }]);
    await sent(koffi.tab, "tel-koffi");
    expect(await joinTab(seat, "tel-awa")).toEqual({ kind: "ask", hints: [{ id: koffi.tab.id, names: ["Koffi"], people: 1, dishes: 2 }] });
    // Celui qui en fait partie, lui, n'est jamais interrogé.
    expect((await sit("tel-koffi")).me).toBe(koffi.me);
  });

  it("une fois la commande partie, on n'y entre qu'en répondant : un geste ne suffit plus", async () => {
    const koffi = await sit("tel-koffi");
    const looking = await arrive("tel-awa");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await sent(koffi.tab, "tel-koffi");
    expect(await take(looking, "tel-awa", ME, "poisson")).toBeNull();
    expect(await send(looking, "tel-awa")).toEqual({ ok: false, problem: "gone" });
    expect(await lookTab(seat, looking.id, "tel-awa")).toBeNull();
    expect((await joinTab(seat, "tel-awa")).kind).toBe("ask");
  });

  it("« oui, je suis avec eux » : il rejoint l'addition", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await sent(koffi.tab, "tel-koffi");
    const awa = await sit("tel-awa", koffi.tab.id);
    expect(awa.tab.id).toBe(koffi.tab.id);
    expect(awa.tab.guests[awa.me].rank).toBe(2);
  });

  it("« non, je viens d'arriver » : une addition à lui, nommée « bis », et le personnel est prévenu", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await sent(koffi.tab, "tel-koffi");
    const awa = await sit("tel-awa", "new");
    expect(awa.tab.id).not.toBe(koffi.tab.id);
    expect(awa.tab.label).toBe(`${seat.tableLabel} bis`);
    expect((await getTab(establishmentId, koffi.tab.id))?.strangers).toBe(true);
    expect(awa.tab.draft).toEqual({});
    // « Pas encore » payée : la question disparaît.
    expect(await keepTab(establishmentId, koffi.tab.id)).toBe(true);
    expect((await getTab(establishmentId, koffi.tab.id))?.strangers).toBe(false);
  });

  it("deux additions à la même table : on demande au suivant avec qui il est", async () => {
    const koffi = await sit("tel-koffi");
    await sit("tel-awa");
    const own = (await leaveTab(seat, koffi.tab.id, "tel-awa"))!;
    const asked = await joinTab(seat, "tel-mariam");
    expect(asked.kind).toBe("ask");
    expect((await sit("tel-mariam", own.id)).tab.id).toBe(own.id);
  });

  it("un panier oublié depuis 30 minutes n'est plus proposé ; celui qui l'a commencé le garde", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await age(koffi.tab, DRAFT_IDLE_MS + 1000);
    const awa = await sit("tel-awa");
    expect(awa.tab.id).not.toBe(koffi.tab.id);
    expect(await take(koffi.tab, "tel-koffi", koffi.me, "riz", 3)).not.toBeNull();
    // Il l'envoie : les deux additions sont à la même table, elles ne peuvent pas porter le même nom.
    const late = await sent(koffi.tab, "tel-koffi");
    expect(late.tab.label).not.toBe(awa.tab.label);
    expect(late.order.tableLabel).toBe(late.tab.label);
    expect(await openTabs()).toEqual(expect.arrayContaining([koffi.tab.id, awa.tab.id]));
  });

  it("4 heures après le dernier geste, la table est libre ; un téléphone de l'addition peut la reprendre", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await sent(koffi.tab, "tel-koffi");
    await age(koffi.tab, TAB_IDLE_MS + 1000);
    const awa = await sit("tel-awa");
    expect(awa.tab.id).not.toBe(koffi.tab.id);
    expect(awa.tab.label).toBe(seat.tableLabel);
    // L'addition n'est pas perdue : le personnel la voit toujours.
    expect((await listOpenTabs(establishmentId)).map((tab) => tab.id)).toContain(koffi.tab.id);
    // Koffi revient : on ne décide pas à sa place.
    expect((await joinTab(seat, "tel-koffi")).kind).toBe("ask");
    const back = await sit("tel-koffi", koffi.tab.id);
    expect(back.me).toBe(koffi.me);
    expect(Date.now() - back.tab.touchedAt).toBeLessThan(60_000);
  });

  it("le lendemain, à la même table, le même téléphone repart de zéro", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await sent(koffi.tab, "tel-koffi");
    await age(koffi.tab, COMEBACK_MS + 1000);
    const next = await sit("tel-koffi");
    expect(next.tab.id).not.toBe(koffi.tab.id);
    expect(next.tab.draft).toEqual({});
  });

  it("efface les vieux paniers jamais envoyés, jamais une addition commandée", async () => {
    const empty = await sit("tel-hesitant");
    await age(empty.tab, COMEBACK_MS + 1000);
    const koffi = await sit("tel-koffi");
    expect(await getTab(establishmentId, empty.tab.id)).toBeNull();
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await sent(koffi.tab, "tel-koffi");
    await age(koffi.tab, COMEBACK_MS + 1000);
    await sit("tel-awa");
    expect(await getTab(establishmentId, koffi.tab.id)).not.toBeNull();
  });

  it("une table supprimée ne reçoit plus personne", async () => {
    await root().collection("tables").doc(seat.tableId).delete();
    expect(await joinTab(seat, "tel-koffi")).toEqual({ kind: "none" });
  });
});

describe("remplir le panier", () => {
  it("un téléphone qui n'est pas de l'addition ne peut ni la lire, ni y toucher, ni l'envoyer", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await sent(koffi.tab, "tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "bissap");
    expect(await lookTab(seat, koffi.tab.id, "tel-voleur")).toBeNull();
    expect(await take(koffi.tab, "tel-voleur", koffi.me, "poisson")).toBeNull();
    expect(await send(koffi.tab, "tel-voleur")).toEqual({ ok: false, problem: "gone" });
    expect((await lookTab(seat, koffi.tab.id, "tel-koffi"))?.draft).toEqual({ [koffi.me]: { bissap: 1 } });
  });

  it("on ne passe pas d'une table à l'autre avec l'addition d'une autre table", async () => {
    const koffi = await sit("tel-koffi");
    const elsewhere = { ...seat, tableId: "autre" };
    expect(await save(koffi.tab, "tel-koffi", [{ kind: "line", who: koffi.me, itemId: "riz", quantity: 1 }], elsewhere)).toBeNull();
    expect(await send(koffi.tab, "tel-koffi", randomUUID(), [], elsewhere)).toEqual({ ok: false, problem: "gone" });
  });

  it("quatre téléphones qui choisissent au même instant ne s'effacent pas l'un l'autre", async () => {
    const all = await Promise.all(["a", "b", "c", "d"].map((device) => sit(`tel-${device}`)));
    await Promise.all(all.map((one, index) => take(one.tab, `tel-${"abcd"[index]}`, one.me, "riz", index + 1)));
    const tab = (await getTab(establishmentId, all[0].tab.id))!;
    expect(all.map((one) => tab.draft[one.me]?.riz)).toEqual([1, 2, 3, 4]);
  });

  it("« Pas avec eux ? » : il part avec ses plats, ses amis et sa remarque", async () => {
    const koffi = await sit("tel-koffi");
    const awa = await sit("tel-awa");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await save(awa.tab, "tel-awa", [
      { kind: "friend", who: "yao333", name: "Yao" },
      { kind: "line", who: awa.me, itemId: "poisson", quantity: 1 },
      { kind: "line", who: "yao333", itemId: "bissap", quantity: 2 },
      { kind: "note", text: "sans piment" },
    ]);
    const own = (await leaveTab(seat, awa.tab.id, "tel-awa"))!;
    expect(guestOf(own, "tel-awa")).toBe(awa.me);
    expect(own.draft).toEqual({ [awa.me]: { poisson: 1 }, yao333: { bissap: 2 } });
    expect(own.notes).toEqual({ [awa.me]: "sans piment" });
    expect([own.guests[awa.me].rank, own.guests.yao333.rank]).toEqual([1, 2]);
    const left = (await getTab(establishmentId, koffi.tab.id))!;
    expect(left.draft).toEqual({ [koffi.me]: { riz: 1 } });
    expect(Object.keys(left.guests)).toEqual([koffi.me]);
  });

  it("une fois la commande partie, on ne quitte plus la table avec « Pas avec eux ? »", async () => {
    const koffi = await sit("tel-koffi");
    await sit("tel-awa");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await sent(koffi.tab, "tel-koffi");
    expect(await leaveTab(seat, koffi.tab.id, "tel-awa")).toBeNull();
  });
});

describe("envoyer pour toute la table", () => {
  it("une seule commande, un seul total, chaque plat avec sa personne, et le chiffre du jour", async () => {
    const before = await stats();
    const koffi = await sit("tel-koffi");
    const awa = await sit("tel-awa");
    await take(koffi.tab, "tel-koffi", SHARED, "poisson");
    await take(koffi.tab, "tel-koffi", koffi.me, "bissap");
    await save(awa.tab, "tel-awa", [{ kind: "line", who: awa.me, itemId: "riz", quantity: 1 }, { kind: "note", text: "bien cuit" }]);

    const { order, tab, joined } = await sent(koffi.tab, "tel-koffi");
    expect(joined).toBe(false);
    expect(order).toMatchObject({ status: "new", total: 11_000, by: "guest", sentBy: koffi.me, tabId: koffi.tab.id, tableLabel: seat.tableLabel, note: "bien cuit", notes: [{ who: awa.me, text: "bien cuit" }] });
    expect(order.lines).toEqual(
      expect.arrayContaining([
        { itemId: "poisson", name: "Poisson braisé", price: 6000, quantity: 1, who: SHARED },
        { itemId: "bissap", name: "Bissap", price: 1000, quantity: 1, who: koffi.me },
        { itemId: "riz", name: "Riz gras", price: 4000, quantity: 1, who: awa.me },
      ]),
    );
    expect(tab).toMatchObject({ draft: {}, notes: {}, total: 11_000, dishes: 3, orders: [order.id], sentBy: koffi.me });
    expect(await stats()).toMatchObject({ orders: before.orders + 1, revenue: before.revenue + 11_000 });
  });

  it("envoyée deux fois avec le même numéro, elle n'est écrite, et comptée, qu'une fois", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    const id = randomUUID();
    const first = await send(koffi.tab, "tel-koffi", id);
    const before = await stats();
    // Entre-temps un plat s'ajoute : renvoyer le même envoi ne doit pas l'emporter.
    await take(koffi.tab, "tel-koffi", koffi.me, "bissap");
    const second = await send(koffi.tab, "tel-koffi", id);
    expect(first).toMatchObject({ ok: true, repeated: false });
    expect(second).toMatchObject({ ok: true, repeated: true, order: { id, total: 4000 } });
    expect(await stats()).toEqual(before);
    expect((await getTab(establishmentId, koffi.tab.id))?.draft).toEqual({ [koffi.me]: { bissap: 1 } });
  });

  it("deux personnes envoient au même instant : un seul envoi part, l'autre apprend qu'il est parti", async () => {
    const koffi = await sit("tel-koffi");
    const awa = await sit("tel-awa");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await take(awa.tab, "tel-awa", awa.me, "poisson");
    const before = await stats();
    const results = await Promise.all([send(koffi.tab, "tel-koffi"), send(awa.tab, "tel-awa")]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.find((result) => !result.ok)).toEqual({ ok: false, problem: "already" });
    expect(await stats()).toMatchObject({ orders: before.orders + 1, revenue: before.revenue + 10_000 });
    expect((await getTab(establishmentId, koffi.tab.id))?.total).toBe(10_000);
  });

  it("ce que le téléphone n'avait pas encore enregistré part avec l'envoi, même si c'est son premier geste", async () => {
    const tab = await arrive("tel-koffi");
    const result = await send(tab, "tel-koffi", randomUUID(), [{ kind: "name", who: ME, name: "Koffi" }, { kind: "line", who: ME, itemId: "riz", quantity: 2 }]);
    expect(result).toMatchObject({ ok: true, order: { total: 8000 } });
    const me = guestOf((await getTab(establishmentId, tab.id))!, "tel-koffi")!;
    expect(result).toMatchObject({ order: { sentBy: me, lines: [{ who: me }] }, tab: { guests: { [me]: { rank: 1, name: "Koffi" } } } });
  });

  it("l'oubli rejoint la commande tant que personne n'a accepté, et ne compte pas pour une deuxième commande", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    const first = await sent(koffi.tab, "tel-koffi");
    const before = await stats();
    await take(koffi.tab, "tel-koffi", koffi.me, "bissap", 2);
    const second = await sent(koffi.tab, "tel-koffi");
    expect(second.joined).toBe(true);
    expect(second.order.id).toBe(first.order.id);
    expect(second.order.total).toBe(6000);
    expect(second.order.lines.at(-1)).toEqual({ itemId: "bissap", name: "Bissap", price: 1000, quantity: 2, who: koffi.me, added: true });
    expect(second.tab).toMatchObject({ total: 6000, dishes: 3, orders: [first.order.id] });
    expect(await stats()).toMatchObject({ orders: before.orders, revenue: before.revenue + 2000 });
  });

  it("une fois acceptée, la suite est un complément : une autre commande, la même addition", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    const first = await sent(koffi.tab, "tel-koffi");
    await setOrderStatus(establishmentId, first.order.id, "accepted");
    await take(koffi.tab, "tel-koffi", koffi.me, "bissap");
    const second = await sent(koffi.tab, "tel-koffi");
    expect(second.joined).toBe(false);
    expect(second.tab).toMatchObject({ total: 5000, dishes: 2, orders: [first.order.id, second.order.id] });
    expect((await getTabOrders(second.tab)).map((order) => order.total)).toEqual([4000, 1000]);
  });

  it("un plat en rupture bloque l'envoi et dit lequel ; un plat retiré de la carte, non", async () => {
    const koffi = await sit("tel-koffi");
    await save(koffi.tab, "tel-koffi", [
      { kind: "line", who: koffi.me, itemId: "riz", quantity: 1 },
      { kind: "line", who: koffi.me, itemId: "disparu", quantity: 1 },
      { kind: "line", who: koffi.me, itemId: "rupture", quantity: 1 },
    ]);
    expect(await send(koffi.tab, "tel-koffi")).toEqual({ ok: false, problem: "unavailable", itemId: "rupture" });
    expect((await getTab(establishmentId, koffi.tab.id))?.draft[koffi.me]).toHaveProperty("riz");
    await take(koffi.tab, "tel-koffi", koffi.me, "rupture", 0);
    expect((await sent(koffi.tab, "tel-koffi")).order.total).toBe(4000);
  });

  it("un choix parti avant l'envoi et arrivé après ne remet pas les plats dans le panier", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    const late = seq;
    await sent(koffi.tab, "tel-koffi");
    const again = await saveTab(seat, koffi.tab.id, "tel-koffi", late, [{ kind: "line", who: koffi.me, itemId: "riz", quantity: 1 }]);
    expect(again?.draft).toEqual({});
    expect((await getTab(establishmentId, koffi.tab.id))?.draft).toEqual({});
    // Un choix plus récent, lui, compte.
    expect((await take(koffi.tab, "tel-koffi", koffi.me, "bissap"))?.draft).toEqual({ [koffi.me]: { bissap: 1 } });
  });

  it("un panier vide ne part pas", async () => {
    const koffi = await sit("tel-koffi");
    expect(await send(koffi.tab, "tel-koffi")).toEqual({ ok: false, problem: "empty" });
  });
});

describe("annuler, refuser", () => {
  it("annulée par la table : elle sort du total et du chiffre du jour, et revient dans le panier", async () => {
    const koffi = await sit("tel-koffi");
    const awa = await sit("tel-awa");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz", 2);
    await take(awa.tab, "tel-awa", SHARED, "poisson");
    const before = await stats();
    const { order } = await sent(koffi.tab, "tel-koffi");
    await setOrderStatus(establishmentId, order.id, "cancelled", { by: "guest" });
    const tab = (await getTab(establishmentId, koffi.tab.id))!;
    expect(tab).toMatchObject({ total: 0, dishes: 0, draft: { [koffi.me]: { riz: 2 }, [SHARED]: { poisson: 1 } }, returned: { by: "guest", reason: "" } });
    expect(await stats()).toMatchObject({ orders: before.orders, revenue: before.revenue });
    // On corrige, on renvoie : une nouvelle commande.
    await take(koffi.tab, "tel-koffi", koffi.me, "riz", 1);
    const again = await sent(koffi.tab, "tel-koffi");
    expect(again.joined).toBe(false);
    expect(again.tab).toMatchObject({ total: 10_000, dishes: 2, returned: null });
  });

  it("refusée par le personnel : les plats reviennent aussi dans le panier, avec les remarques", async () => {
    const koffi = await sit("tel-koffi");
    await save(koffi.tab, "tel-koffi", [{ kind: "line", who: koffi.me, itemId: "poisson", quantity: 1 }, { kind: "note", text: "sans piment" }]);
    const { order } = await sent(koffi.tab, "tel-koffi");
    await setOrderStatus(establishmentId, order.id, "rejected", { rejectReason: "Plus de poisson" });
    expect(await getTab(establishmentId, koffi.tab.id)).toMatchObject({ total: 0, draft: { [koffi.me]: { poisson: 1 } }, notes: { [koffi.me]: "sans piment" }, returned: { by: "staff", reason: "Plus de poisson" } });
  });

  it("annulée par le personnel après avoir été acceptée : elle sort du total, rien ne revient", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    const { order } = await sent(koffi.tab, "tel-koffi");
    await setOrderStatus(establishmentId, order.id, "accepted");
    await setOrderStatus(establishmentId, order.id, "cancelled");
    expect(await getTab(establishmentId, koffi.tab.id)).toMatchObject({ total: 0, dishes: 0, draft: {} });
  });
});

describe("le personnel", () => {
  const beer = { lines: [{ itemId: "bissap", name: "Bissap", price: 1000, quantity: 2 }], total: 2000 };

  it("ajoute ce qui est commandé de vive voix : déjà accepté, sur la même addition", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await sent(koffi.tab, "tel-koffi");
    const before = await stats();
    const id = randomUUID();
    const added = (await staffOrder(seat, koffi.tab.id, id, beer))!;
    expect(added.order).toMatchObject({ status: "accepted", by: "staff", tableLabel: seat.tableLabel, lines: [{ who: SHARED, quantity: 2 }] });
    expect(added.tab).toMatchObject({ total: 6000, dishes: 3 });
    expect(added.repeated).toBe(false);
    expect(await stats()).toMatchObject({ orders: before.orders + 1, revenue: before.revenue + 2000 });
    // Renvoyé parce que la réponse s'est perdue : rien en double.
    const again = (await staffOrder(seat, koffi.tab.id, id, beer))!;
    expect(again.tab.total).toBe(6000);
    // Rien ne sonne une deuxième fois en cuisine.
    expect(again.repeated).toBe(true);
    expect((await stats()).orders).toBe(before.orders + 1);
  });

  it("la suite envoyée par les clients ne rejoint jamais une commande du serveur", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await sent(koffi.tab, "tel-koffi");
    await staffOrder(seat, koffi.tab.id, randomUUID(), beer);
    await take(koffi.tab, "tel-koffi", koffi.me, "bissap");
    expect((await sent(koffi.tab, "tel-koffi")).joined).toBe(false);
  });

  it("ouvre une table où personne n'a de téléphone ; un client qui scanne ensuite peut la rejoindre", async () => {
    const opened = (await staffOrder(seat, null, randomUUID(), beer))!;
    expect(opened.tab).toMatchObject({ guests: {}, total: 2000, dishes: 2, label: seat.tableLabel });
    expect(opened.order.tableLabel).toBe(seat.tableLabel);
    expect(await openTabs()).toEqual([opened.tab.id]);
    expect(await joinTab(seat, "tel-koffi")).toMatchObject({ kind: "ask", hints: [{ names: [], people: 0, dishes: 2 }] });
    expect((await sit("tel-koffi", opened.tab.id)).tab.total).toBe(2000);
  });

  it("prend la table vide que des clients regardent déjà, sans en ouvrir une deuxième", async () => {
    const looking = await arrive("tel-koffi");
    const opened = (await staffOrder(seat, null, randomUUID(), beer))!;
    expect(opened.tab.id).toBe(looking.id);
    expect(opened.tab).toMatchObject({ total: 2000, dishes: 2, label: seat.tableLabel, orders: [opened.order.id] });
    expect(await openTabs()).toEqual([looking.id]);
    expect((await joinTab(seat, "tel-koffi")).kind).toBe("ask");
  });

  it("n'ajoute rien à une addition payée, ni à celle d'une autre table", async () => {
    const opened = (await staffOrder(seat, null, randomUUID(), beer))!;
    expect(await staffOrder({ ...seat, tableId: "autre" }, opened.tab.id, randomUUID(), beer)).toBeNull();
    await payTab(establishmentId, opened.tab.id);
    expect(await staffOrder(seat, opened.tab.id, randomUUID(), beer)).toBeNull();
  });

  it("« Payée » ferme l'addition, efface les prénoms et libère la table", async () => {
    const koffi = await sit("tel-koffi");
    await save(koffi.tab, "tel-koffi", [{ kind: "name", who: koffi.me, name: "Koffi" }, { kind: "line", who: koffi.me, itemId: "riz", quantity: 1 }]);
    await sent(koffi.tab, "tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "bissap");
    const paid = (await payTab(establishmentId, koffi.tab.id))!;
    expect(paid).toMatchObject({ status: "paid", draft: {}, total: 4000 });
    expect(paid.guests[koffi.me].name).toBe("");
    expect(await openTabs()).toEqual([]);
    expect((await listOpenTabs(establishmentId)).map((tab) => tab.id)).not.toContain(koffi.tab.id);
    expect(await payTab(establishmentId, koffi.tab.id)).toBeNull();
    // Le téléphone ne peut plus rien y changer, et le client suivant a un panier neuf.
    expect(await take(koffi.tab, "tel-koffi", koffi.me, "riz")).toBeNull();
    expect((await sit("tel-awa")).tab.id).not.toBe(koffi.tab.id);
  });

  it("« Rouvrir » défait « Payée » pendant un quart d'heure, même si la table a été reprise", async () => {
    const koffi = await sit("tel-koffi");
    await take(koffi.tab, "tel-koffi", koffi.me, "riz");
    await sent(koffi.tab, "tel-koffi");
    await payTab(establishmentId, koffi.tab.id);
    const awa = await sit("tel-awa");
    expect(awa.tab.label).toBe(seat.tableLabel);
    expect(await reopenTab(establishmentId, koffi.tab.id)).toBe(true);
    expect(await getTab(establishmentId, koffi.tab.id)).toMatchObject({ status: "open", label: `${seat.tableLabel} bis`, paidAt: null });
    expect(await openTabs()).toEqual(expect.arrayContaining([koffi.tab.id, awa.tab.id]));

    await payTab(establishmentId, koffi.tab.id);
    await root().collection("tabs").doc(koffi.tab.id).update({ paidAt: Date.now() - REOPEN_MS - 1000 });
    expect(await reopenTab(establishmentId, koffi.tab.id)).toBe(false);
  });
});
