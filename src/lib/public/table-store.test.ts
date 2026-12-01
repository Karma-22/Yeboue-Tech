import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Tab } from "@/lib/db/types";
import { applyChanges, guestOf, SHARED, type TabHint } from "@/lib/orders/tab";
import type { TableAnswer, TableRequest } from "./table-api";
import { IDLE_TABLE, TableStore } from "./table-store";

/*
 * Le panier vu d'un téléphone, avec un faux serveur : Internet qui coupe, une
 * réponse perdue, deux téléphones à la fois. Les vraies écritures sont essayées
 * dans src/lib/db/tabs.emulator.test.ts.
 */

const NOW = Date.UTC(2026, 10, 30, 20);

/** Un serveur en mémoire, qui suit les mêmes règles que le vrai. */
class Server {
  tab: Tab = { ...IDLE_TABLE.tab, id: "addition-1", establishmentId: "e", guests: {}, createdAt: NOW, touchedAt: NOW };
  calls: string[] = [];
  hints: TabHint[] | null = null;
  /** Internet est coupé : rien ne part. */
  down = false;
  /** Le serveur reçoit et traite, mais sa réponse se perd en route. */
  mute = false;
  problem: TableAnswer | null = null;
  /** Le serveur met ce temps à répondre. */
  delay = 0;
  watchers = new Map<string, (tab: Tab | null, live: boolean) => void>();
  sent: { lines: Tab["draft"]; by: string }[] = [];

  push(patch: Partial<Tab>) {
    this.tab = { ...this.tab, ...patch, rev: this.tab.rev + 1 };
    this.watchers.forEach((watcher) => watcher(this.tab, true));
  }

  call = (device: string) => async (request: TableRequest): Promise<TableAnswer> => {
    this.calls.push(request.op);
    if (this.down) throw new TypeError("Failed to fetch");
    const answer = this.handle(device, structuredClone(request));
    if (this.delay) await new Promise((resolve) => setTimeout(resolve, this.delay));
    if (this.mute) throw new TypeError("Failed to fetch");
    return answer;
  };

  private handle(device: string, request: TableRequest): TableAnswer {
    const now = NOW;
    if (this.problem) return this.problem;
    if (request.op === "join") {
      const known = this.keyOf(device);
      if (!known && (this.hints || this.tab.orderedAt !== null) && !request.with) return { ok: true, kind: "ask", hints: this.hints ?? [], now };
      if (request.with === "new") this.tab = { ...this.tab, id: "addition-2", guests: {}, draft: {}, orders: [], orderedAt: null, rev: 0 };
      // S'asseoir, c'est regarder ; répondre à la question, c'est compter.
      if (request.with) this.seat(device);
      return { ok: true, kind: "in", tab: this.tab, device, now };
    }
    if (request.tabId !== this.tab.id) return { ok: false, problem: "gone", now };
    if (!this.keyOf(device) && this.tab.orderedAt !== null) return { ok: false, problem: "gone", now };
    if (request.op === "look") return { ok: true, kind: "in", tab: this.tab, device, now };
    const me = this.keyOf(device) ?? this.seat(device);
    if (request.op === "leave") {
      this.tab = { ...this.tab, id: "addition-3", rev: 0 };
      return { ok: true, kind: "in", tab: this.tab, device, now };
    }
    if (request.op === "send" && this.tab.requests.includes(request.requestId)) return { ok: true, kind: "sent", tab: this.tab, device, repeated: true, now };
    if (this.tab.status === "paid") return { ok: false, problem: "gone", now };
    const late = request.seq <= (this.tab.guests[me].seq ?? 0);
    const next = applyChanges(this.tab, me, late ? [] : request.changes, NOW);
    next.guests[me].seq = Math.max(request.seq, this.tab.guests[me].seq ?? 0);
    if (request.op === "save") {
      if (!late) this.push(next);
      return { ok: true, kind: "in", tab: this.tab, device, now };
    }
    if (Object.keys(next.draft).length === 0) return { ok: false, problem: "already", now };
    this.sent.push({ lines: next.draft, by: me });
    this.push({ ...next, draft: {}, sentBy: me, returned: null, orderedAt: NOW, orders: [...this.tab.orders, request.requestId], requests: [...this.tab.requests, request.requestId] });
    return { ok: true, kind: "sent", tab: this.tab, device, repeated: false, now };
  }

  private seat(device: string): string {
    const me = `${device}0000000`.slice(0, 6);
    this.tab = { ...this.tab, rev: this.tab.rev + 1, guests: { ...this.tab.guests, [me]: { rank: Object.keys(this.tab.guests).length + 1, name: "", device, friend: false, touchedAt: NOW } } };
    return me;
  }

  private keyOf(device: string) {
    return guestOf(this.tab, device);
  }
}

let server: Server;
const stores: TableStore[] = [];
/** Les téléphones dont l'écran est éteint, ou sur une autre application. */
const asleep = new Set<string>();
function phone(device: string, { live = true } = {}) {
  const store = new TableStore({
    call: server.call(device),
    visible: () => !asleep.has(device),
    watch: live
      ? async (tab, onChange) => {
          server.watchers.set(device, onChange);
          onChange(server.tab.id === tab.id ? server.tab : null, true);
          return () => server.watchers.delete(device);
        }
      : undefined,
  });
  stores.push(store);
  store.start();
  return store;
}
const settle = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
const draft = (store: TableStore) => store.get().tab.draft;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  asleep.clear();
  server = new Server();
});
afterEach(() => {
  stores.splice(0).forEach((store) => store.stop());
  vi.useRealTimers();
});

/** Un téléphone qui a déjà fait un geste : il compte à table. */
async function seated(device: string, options?: { live: boolean }) {
  const store = phone(device, options);
  await settle();
  store.setName(store.get().me, device);
  await settle(1_000);
  expect(store.get().me).not.toBe(IDLE_TABLE.me);
  return store;
}

describe("regarder, puis compter", () => {
  it("ouvrir la page ne fait pas une personne : rien n'est écrit", async () => {
    const koffi = phone("koffi");
    await settle(60_000);
    expect(koffi.get().phase).toBe("in");
    expect(server.calls).toEqual(["join"]);
    expect(server.tab.guests).toEqual({});
    // À l'écran, il est là quand même, tout seul.
    expect(Object.keys(koffi.get().tab.guests)).toEqual([koffi.get().me]);
  });

  it("le premier geste en fait une personne", async () => {
    const koffi = phone("koffi");
    await settle();
    koffi.setLine(koffi.get().me, "riz", 1);
    await settle(1_000);
    const { me } = koffi.get();
    expect(me).toBe(guestOf(server.tab, "koffi"));
    expect(draft(koffi)).toEqual({ [me]: { riz: 1 } });
    expect(Object.keys(koffi.get().tab.guests)).toHaveLength(1);
  });

  it("sa page est ouverte et quelqu'un d'autre choisit : il compte, sans rien toucher", async () => {
    const koffi = phone("koffi");
    const awa = phone("awa");
    await settle();
    koffi.setLine(koffi.get().me, "riz", 1);
    await settle(10_000);
    expect(Object.values(server.tab.guests).map((guest) => guest.device)).toEqual(["koffi", "awa"]);
    expect(awa.get().me).toBe(guestOf(server.tab, "awa"));
    expect(Object.keys(koffi.get().tab.guests)).toHaveLength(2);
  });

  it("son écran est éteint, ou il est parti : il ne compte pas", async () => {
    asleep.add("curieux");
    phone("curieux");
    const koffi = phone("koffi");
    await settle();
    koffi.setLine(koffi.get().me, "riz", 1);
    await settle(60_000);
    expect(Object.values(server.tab.guests).map((guest) => guest.device)).toEqual(["koffi"]);
    expect(Object.keys(koffi.get().tab.guests)).toHaveLength(1);
  });

  it("la commande part sans lui : en revenant, il doit dire s'il est avec eux", async () => {
    asleep.add("awa");
    const awa = phone("awa");
    const koffi = await seated("koffi");
    koffi.setLine(koffi.get().me, "riz", 1);
    expect((await koffi.send()).ok).toBe(true);
    await settle(1_000);
    expect(awa.get().phase).toBe("asking");
    await awa.join("addition-1");
    expect(awa.get()).toMatchObject({ phase: "in" });
    expect(Object.keys(awa.get().tab.guests)).toHaveLength(2);
  });

  it("« Pas avec eux ? » sans avoir encore rien touché : il s'assoit ailleurs, et y compte", async () => {
    const koffi = await seated("koffi");
    asleep.add("awa");
    const awa = phone("awa");
    await settle();
    expect(Object.keys(awa.get().tab.guests)).toHaveLength(2);
    expect(await awa.leave()).toBe(true);
    expect(server.calls.at(-1)).toBe("join");
    expect(awa.get().tab.id).toBe("addition-2");
    expect(Object.values(awa.get().tab.guests).map((guest) => guest.device)).toEqual(["awa"]);
    expect(koffi.get().tab.id).toBe("addition-1");
  });
});

describe("choisir", () => {
  it("s'affiche tout de suite, avant que le serveur réponde", async () => {
    const koffi = phone("koffi");
    koffi.setLine(koffi.get().me, "riz", 1);
    expect(Object.values(draft(koffi))).toEqual([{ riz: 1 }]);
    await settle(1_000);
    expect(koffi.get().phase).toBe("in");
    expect(server.tab.draft).toEqual({ [koffi.get().me]: { riz: 1 } });
    expect(draft(koffi)).toEqual(server.tab.draft);
  });

  it("regroupe les gestes rapprochés en un seul message", async () => {
    const koffi = phone("koffi");
    await settle();
    const provisional = koffi.get().me;
    for (let quantity = 1; quantity <= 5; quantity += 1) koffi.setLine(provisional, "riz", quantity);
    koffi.setLine(provisional, "bissap", 2);
    await settle(1_000);
    expect(server.calls).toEqual(["join", "save"]);
    expect(server.tab.draft).toEqual({ [koffi.get().me]: { riz: 5, bissap: 2 } });
  });

  it("deux téléphones se voient en direct", async () => {
    const koffi = await seated("koffi");
    const awa = await seated("awa");
    awa.setLine(awa.get().me, "poisson", 1);
    await settle(1_000);
    expect(draft(koffi)).toEqual({ [awa.get().me]: { poisson: 1 } });
    expect(Object.keys(koffi.get().tab.guests)).toHaveLength(2);
    expect(koffi.get().live).toBe(true);
  });

  it("sans écoute en direct, le panier des autres arrive à chaque geste, ou en le relisant", async () => {
    const koffi = await seated("koffi", { live: false });
    const awa = await seated("awa");
    awa.setLine(awa.get().me, "poisson", 1);
    await settle(1_000);
    expect(draft(koffi)).toEqual({});
    await koffi.look();
    expect(draft(koffi)).toEqual({ [awa.get().me]: { poisson: 1 } });
    koffi.setLine(koffi.get().me, "riz", 1);
    await settle(1_000);
    expect(Object.keys(draft(koffi))).toHaveLength(2);
  });

  it("une version plus ancienne, arrivée en retard, ne remplace pas la plus récente", async () => {
    const koffi = await seated("koffi");
    const old = server.tab;
    koffi.setLine(koffi.get().me, "riz", 2);
    await settle(1_000);
    server.watchers.get("koffi")!(old, true);
    expect(draft(koffi)).toEqual({ [koffi.get().me]: { riz: 2 } });
  });

  it("ajoute un ami sans téléphone, et choisit pour lui sans attendre, même avant de compter soi-même", async () => {
    const koffi = phone("koffi");
    await settle();
    const yao = koffi.addFriend("Yao");
    koffi.setLine(yao, "alloco", 1);
    koffi.setLine(SHARED, "poisson", 1);
    expect(koffi.get().tab.guests[yao]).toMatchObject({ name: "Yao", rank: 2, friend: true });
    await settle(1_000);
    expect(server.tab.draft).toEqual({ [yao]: { alloco: 1 }, [SHARED]: { poisson: 1 } });
    expect(server.tab.guests[yao]).toMatchObject({ name: "Yao", device: "koffi", friend: true });
  });
});

describe("Internet coupe", () => {
  it("les choix restent sur le téléphone, et partent dès qu'il revient", async () => {
    const koffi = await seated("koffi");
    server.down = true;
    koffi.setLine(koffi.get().me, "riz", 3);
    await settle(1_000);
    expect(koffi.get().offline).toBe(true);
    expect(draft(koffi)).toEqual({ [koffi.get().me]: { riz: 3 } });
    server.down = false;
    koffi.wake();
    await settle(50);
    expect(koffi.get().offline).toBe(false);
    expect(server.tab.draft).toEqual({ [koffi.get().me]: { riz: 3 } });
  });

  it("réessaie tout seul, de moins en moins souvent", async () => {
    server.down = true;
    phone("koffi");
    await settle(60_000);
    const tries = server.calls.length;
    expect(tries).toBeGreaterThanOrEqual(5);
    expect(tries).toBeLessThanOrEqual(7);
    server.down = false;
    await settle(31_000);
    expect(stores[0].get().phase).toBe("in");
  });

  it("une réponse perdue ne double rien : le même changement repart, avec la même valeur", async () => {
    const koffi = phone("koffi");
    await settle();
    server.mute = true;
    koffi.setLine(koffi.get().me, "riz", 2);
    await settle(1_000);
    server.mute = false;
    await settle(5_000);
    expect(server.tab.draft).toEqual({ [koffi.get().me]: { riz: 2 } });
    expect(koffi.get().offline).toBe(false);
  });

  it("on peut choisir avant même d'être assis : tout prend la bonne place ensuite", async () => {
    server.down = true;
    const koffi = phone("koffi");
    koffi.setLine(koffi.get().me, "riz", 1);
    koffi.setNote("sans piment");
    await settle(500);
    server.down = false;
    koffi.wake();
    await settle(1_000);
    const { me } = koffi.get();
    expect(server.tab.draft).toEqual({ [me]: { riz: 1 } });
    expect(server.tab.notes).toEqual({ [me]: "sans piment" });
  });
});

describe("envoyer", () => {
  it("part avec ce qui n'était pas encore enregistré", async () => {
    const koffi = phone("koffi");
    await settle();
    koffi.setLine(koffi.get().me, "riz", 2);
    expect(await koffi.send()).toEqual({ ok: true, tabId: "addition-1", repeated: false });
    expect(koffi.get().news).toBeNull();
    expect(server.sent).toEqual([{ lines: { [koffi.get().me]: { riz: 2 } }, by: koffi.get().me }]);
    expect(draft(koffi)).toEqual({});
    await settle(2_000);
    // Rien ne revient dans le panier après coup.
    expect(server.tab.draft).toEqual({});
    expect(server.calls).toEqual(["join", "send"]);
  });

  it("attend l'enregistrement en route : arrivé après, il remettrait les plats dans le panier", async () => {
    const koffi = phone("koffi");
    await settle();
    server.delay = 800;
    koffi.setLine(koffi.get().me, "riz", 1);
    await settle(500);
    const sending = koffi.send();
    await settle(5_000);
    expect((await sending).ok).toBe(true);
    expect(server.calls).toEqual(["join", "save", "send"]);
    expect(server.tab.draft).toEqual({});
    expect(draft(koffi)).toEqual({});
  });

  it("réponse perdue : le deuxième essai porte le même numéro, une seule commande part", async () => {
    const koffi = phone("koffi");
    await settle();
    koffi.setLine(koffi.get().me, "riz", 1);
    server.mute = true;
    expect(await koffi.send()).toEqual({ ok: false, problem: "lost" });
    server.mute = false;
    expect(await koffi.send()).toEqual({ ok: true, tabId: "addition-1", repeated: true });
    expect(server.sent).toHaveLength(1);
    await settle(5_000);
    expect(server.tab.draft).toEqual({});
  });

  it("quelqu'un d'autre vient d'envoyer : on l'apprend, sans deuxième envoi", async () => {
    const koffi = await seated("koffi", { live: false });
    const awa = await seated("awa");
    koffi.setLine(koffi.get().me, "riz", 1);
    await settle(1_000);
    expect((await awa.send()).ok).toBe(true);
    expect(await koffi.send()).toEqual({ ok: false, problem: "already" });
    await settle();
    expect(draft(koffi)).toEqual({});
    expect(server.sent).toHaveLength(1);
  });

  it("un autre téléphone envoie : celui-ci l'apprend, mais pas celui qui a envoyé", async () => {
    const koffi = await seated("koffi");
    const awa = await seated("awa");
    awa.setLine(awa.get().me, "riz", 1);
    await awa.send();
    expect(koffi.get().news).toEqual({ kind: "sent", by: awa.get().me });
    expect(awa.get().news).toBeNull();
    koffi.clearNews();
    expect(koffi.get().news).toBeNull();
    // Ce que le serveur du restaurant ajoute n'est pas un envoi de la table.
    server.push({ orders: [...server.tab.orders, "prise-de-vive-voix"], total: 3000 });
    expect(koffi.get().news).toBeNull();
  });

  it("une commande revient dans le panier : tous les téléphones le savent", async () => {
    const koffi = phone("koffi");
    await settle();
    koffi.setLine(koffi.get().me, "riz", 1);
    await koffi.send();
    server.push({ draft: { [koffi.get().me]: { riz: 1 } }, returned: { by: "staff", reason: "Plus de riz" } });
    expect(koffi.get().news).toEqual({ kind: "returned" });
    expect(draft(koffi)).toEqual({ [koffi.get().me]: { riz: 1 } });
  });

  it("un refus garde tout dans le panier", async () => {
    const koffi = phone("koffi");
    await settle();
    koffi.setLine(koffi.get().me, "riz", 1);
    server.problem = { ok: false, problem: "unavailable", itemId: "riz", now: NOW };
    expect(await koffi.send()).toEqual({ ok: false, problem: "unavailable", itemId: "riz" });
    expect(draft(koffi)).toEqual({ [koffi.get().me]: { riz: 1 } });
  });
});

describe("la table", () => {
  it("pose la question une seule fois, et la réponse est suivie", async () => {
    server.hints = [{ id: "addition-1", names: ["Koffi"], people: 1, dishes: 2 }];
    const awa = phone("awa");
    await settle();
    expect(awa.get().phase).toBe("asking");
    expect(awa.get().hints).toEqual(server.hints);
    awa.setLine(awa.get().me, "riz", 1);
    expect(await awa.send()).toEqual({ ok: false, problem: "ask" });
    await awa.join("new");
    await settle(1_000);
    expect(awa.get()).toMatchObject({ phase: "in", hints: [] });
    expect(awa.get().tab.id).toBe("addition-2");
    // Ce qui avait été choisi avant de répondre n'est pas perdu.
    expect(draft(awa)).toEqual({ [awa.get().me]: { riz: 1 } });
  });

  it("« Payée » : le téléphone remercie, et le geste suivant ouvre un panier neuf", async () => {
    const koffi = phone("koffi");
    await settle();
    koffi.setLine(koffi.get().me, "riz", 1);
    await koffi.send();
    server.push({ status: "paid", draft: {} });
    expect(koffi.get().phase).toBe("paid");
    server.tab = { ...server.tab, id: "addition-9", status: "open", guests: {}, orders: [], draft: {}, orderedAt: null, rev: 0 };
    koffi.setLine(koffi.get().me, "bissap", 1);
    await settle(2_000);
    expect(koffi.get()).toMatchObject({ phase: "in" });
    expect(koffi.get().tab.id).toBe("addition-9");
    expect(draft(koffi)).toEqual({ [koffi.get().me]: { bissap: 1 } });
  });

  it("l'addition a disparu : on s'assoit de nouveau, sans perdre le dernier choix", async () => {
    const koffi = await seated("koffi", { live: false });
    server.tab = { ...server.tab, id: "addition-7", guests: {}, rev: 0 };
    koffi.setLine(koffi.get().me, "riz", 1);
    await settle(3_000);
    expect(koffi.get().tab.id).toBe("addition-7");
    expect(server.tab.draft).toEqual({ [koffi.get().me]: { riz: 1 } });
  });

  it("« Pas avec eux ? » enregistre d'abord les derniers choix", async () => {
    const koffi = await seated("koffi");
    koffi.setLine(koffi.get().me, "riz", 1);
    expect(await koffi.leave()).toBe(true);
    expect(server.calls).toEqual(["join", "save", "save", "leave"]);
    expect(koffi.get().tab.id).toBe("addition-3");
  });

  it("base verrouillée ou code changé : le téléphone le sait, et garde le panier", async () => {
    server.problem = { ok: false, problem: "locked", now: NOW };
    const koffi = phone("koffi");
    koffi.setLine(koffi.get().me, "riz", 1);
    await settle(1_000);
    expect(koffi.get().problem).toBe("locked");
    expect(await koffi.send()).toEqual({ ok: false, problem: "locked" });
    expect(Object.values(draft(koffi))).toEqual([{ riz: 1 }]);
  });

  it("recharge la page sans perdre un geste, même si l'horloge du téléphone retarde", async () => {
    const before = phone("koffi");
    await settle();
    before.setLine(before.get().me, "riz", 1);
    await settle(1_000);
    before.stop();
    vi.setSystemTime(NOW - 3_600_000);
    const after = phone("koffi");
    await settle();
    expect(draft(after)).toEqual({ [after.get().me]: { riz: 1 } });
    after.setLine(after.get().me, "riz", 2);
    await settle(1_000);
    expect(server.tab.draft).toEqual({ [after.get().me]: { riz: 2 } });
  });
});
