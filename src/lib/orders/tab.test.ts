import { describe, expect, it } from "vitest";
import type { Guest, Order, Tab } from "@/lib/db/types";
import { MAX_LINES } from "./rules";
import {
  applyChanges,
  BUSY_MS,
  cleanName,
  DRAFT_IDLE_MS,
  draftLines,
  equalShare,
  freeLabel,
  giveBack,
  groupLines,
  guestName,
  guestOf,
  guestsOf,
  hintOf,
  isAlive,
  isBlank,
  MAX_FRIENDS,
  ME,
  nextRank,
  READING_MS,
  SHARED,
  shares,
  stillChoosing,
  TAB_IDLE_MS,
} from "./tab";

const NOW = Date.UTC(2026, 10, 30, 20);
const guest = (rank: number, device: string, more: Partial<Guest> = {}): Guest => ({ rank, name: "", device, friend: false, touchedAt: NOW, ...more });
const words = { person: (rank: number) => `Personne ${rank}`, shared: "À partager" };

const tab = (more: Partial<Tab> = {}): Tab => ({
  id: "addition",
  establishmentId: "e",
  tableId: "t4",
  label: "Salle — Table 4",
  status: "open",
  guests: { koffi1: guest(1, "tel-koffi", { name: "Koffi" }), awa222: guest(2, "tel-awa"), yao333: guest(3, "tel-awa", { friend: true, name: "Yao" }) },
  draft: {},
  notes: {},
  orders: [],
  requests: [],
  total: 0,
  dishes: 0,
  sentBy: null,
  returned: null,
  strangers: false,
  rev: 0,
  createdAt: NOW,
  touchedAt: NOW,
  orderedAt: null,
  paidAt: null,
  ...more,
});
const line = (itemId: string, price: number, quantity: number, who?: string) => ({ itemId, name: itemId, price, quantity, ...(who ? { who } : {}) });

describe("les personnes à table", () => {
  it("retrouve la personne qui tient un téléphone, et les amis pour qui elle choisit", () => {
    expect(guestOf(tab(), "tel-awa")).toBe("awa222");
    expect(guestsOf(tab(), "tel-awa")).toEqual(["awa222", "yao333"]);
    expect(guestOf(tab(), "tel-inconnu")).toBeNull();
  });

  it("donne à chacun un nom, même sans prénom", () => {
    expect(guestName(tab(), "koffi1", words)).toBe("Koffi");
    expect(guestName(tab(), "awa222", words)).toBe("Personne 2");
    expect(guestName(tab(), SHARED, words)).toBe("À partager");
  });

  it("ne redonne jamais le numéro de quelqu'un qui est parti", () => {
    expect(nextRank({ guests: { a: guest(1, "x"), c: guest(3, "y") } })).toBe(4);
    expect(nextRank({ guests: {} })).toBe(1);
  });

  it("nettoie un prénom", () => {
    expect(cleanName("  Awa \n Marie\u0000 ")).toBe("Awa Marie");
    expect(cleanName("x".repeat(80))).toHaveLength(24);
    expect(cleanName(" \n ")).toBe("");
  });
});

describe("le panier de la table", () => {
  it("garde les plats de chacun, et ceux à partager", () => {
    const next = applyChanges(tab(), "koffi1", [
      { kind: "line", who: "koffi1", itemId: "poisson", quantity: 1 },
      { kind: "line", who: SHARED, itemId: "attieke", quantity: 2 },
    ], NOW);
    expect(next.draft).toEqual({ koffi1: { poisson: 1 }, [SHARED]: { attieke: 2 } });
    expect(draftLines(next.draft)).toContainEqual({ who: SHARED, itemId: "attieke", quantity: 2 });
  });

  it("« moi », dans un message, est la personne qui tient le téléphone", () => {
    const next = applyChanges(tab(), "awa222", [{ kind: "line", who: ME, itemId: "riz", quantity: 1 }, { kind: "name", who: ME, name: "Awa" }], NOW);
    expect(next.draft).toEqual({ awa222: { riz: 1 } });
    expect(next.guests.awa222.name).toBe("Awa");
    expect(next.guests).not.toHaveProperty(ME);
  });

  it("reçu deux fois, un changement ne compte qu'une fois", () => {
    const change = [{ kind: "line" as const, who: "koffi1", itemId: "poisson", quantity: 2 }];
    const once = applyChanges(tab(), "koffi1", change, NOW);
    expect(applyChanges({ ...tab(), ...once }, "koffi1", change, NOW).draft).toEqual(once.draft);
  });

  it("laisse chacun corriger tout le panier, comme un carnet au milieu de la table", () => {
    const full = tab({ draft: { awa222: { riz: 1 } } });
    expect(applyChanges(full, "koffi1", [{ kind: "line", who: "awa222", itemId: "riz", quantity: 0 }], NOW).draft).toEqual({});
  });

  it("ignore ce qui n'a pas de sens, sans bloquer le reste", () => {
    const next = applyChanges(tab(), "koffi1", [
      { kind: "line", who: "fantome", itemId: "riz", quantity: 1 },
      { kind: "line", who: "koffi1", itemId: "riz", quantity: 9999 },
      { kind: "line", who: "koffi1", itemId: "eau", quantity: -3 },
    ], NOW);
    expect(next.draft).toEqual({ koffi1: { riz: 50 } });
  });

  it("ne grossit pas sans fin", () => {
    const changes = Array.from({ length: MAX_LINES + 30 }, (_, index) => ({ kind: "line" as const, who: "koffi1", itemId: `i${index}`, quantity: 1 }));
    expect(draftLines(applyChanges(tab(), "koffi1", changes, NOW).draft)).toHaveLength(MAX_LINES);
  });

  it("laisse chacun se nommer, lui et ses amis, mais pas les autres", () => {
    const next = applyChanges(tab(), "awa222", [
      { kind: "name", who: "awa222", name: " Awa " },
      { kind: "name", who: "yao333", name: "Yao K." },
      { kind: "name", who: "koffi1", name: "Voleur" },
    ], NOW);
    expect([next.guests.awa222.name, next.guests.yao333.name, next.guests.koffi1.name]).toEqual(["Awa", "Yao K.", "Koffi"]);
  });

  it("ajoute un ami sans téléphone, une seule fois même si le changement se répète", () => {
    const change = [{ kind: "friend" as const, who: "fanta4", name: "Fanta" }];
    const once = applyChanges(tab(), "koffi1", change, NOW);
    expect(once.guests.fanta4).toEqual({ rank: 4, name: "Fanta", device: "tel-koffi", friend: true, touchedAt: NOW });
    const twice = applyChanges({ ...tab(), ...once }, "koffi1", change, NOW + 5);
    expect(Object.keys(twice.guests)).toHaveLength(4);
    expect(applyChanges(tab(), "koffi1", [{ kind: "friend", who: "../../x", name: "" }], NOW).guests).not.toHaveProperty("../../x");
  });

  it("limite le nombre d'amis d'un téléphone", () => {
    const changes = Array.from({ length: 25 }, (_, index) => ({ kind: "friend" as const, who: `ami${String(index).padStart(3, "0")}`, name: "" }));
    const next = applyChanges(tab(), "koffi1", changes, NOW);
    expect(guestsOf(next, "tel-koffi")).toHaveLength(MAX_FRIENDS + 1);
  });

  it("garde une remarque par personne", () => {
    const next = applyChanges(tab({ notes: { awa222: "bien cuit" } }), "koffi1", [{ kind: "note", text: " sans piment " }], NOW);
    expect(next.notes).toEqual({ awa222: "bien cuit", koffi1: "sans piment" });
    expect(applyChanges({ ...tab(), ...next }, "koffi1", [{ kind: "note", text: "  " }], NOW).notes).toEqual({ awa222: "bien cuit" });
  });

  it("note le dernier geste de la personne", () => {
    expect(applyChanges(tab(), "koffi1", [], NOW + 500).guests.koffi1.touchedAt).toBe(NOW + 500);
  });

  it("reprend les plats d'une commande annulée ou refusée, chacun les siens", () => {
    const back = giveBack(tab({ draft: { koffi1: { riz: 1 } } }), {
      lines: [line("riz", 1000, 2, "koffi1"), line("poisson", 6000, 1, SHARED), line("eau", 500, 1, "parti"), line("jus", 800, 1)],
      notes: [{ who: "awa222", text: "bien cuit" }, { who: "parti", text: "rien" }],
    });
    expect(back.draft).toEqual({ koffi1: { riz: 3 }, [SHARED]: { poisson: 1, eau: 1, jus: 1 } });
    expect(back.notes).toEqual({ awa222: "bien cuit" });
  });
});

describe("« quelqu'un choisit encore »", () => {
  it("prévient si quelqu'un vient de toucher à son panier", () => {
    const busy = tab({ draft: { awa222: { riz: 1 } } });
    expect(stillChoosing(busy, "tel-koffi", NOW + 2_000)).toEqual([{ key: "awa222", busy: true }]);
    expect(stillChoosing(busy, "tel-koffi", NOW + BUSY_MS)).toEqual([]);
  });

  it("prévient si quelqu'un n'a encore rien choisi, mais ne l'attend pas toujours", () => {
    const waiting = tab({ draft: { koffi1: { riz: 1 } } });
    expect(stillChoosing(waiting, "tel-koffi", NOW + 60_000)).toEqual([{ key: "awa222", busy: false }]);
    expect(stillChoosing(waiting, "tel-koffi", NOW + READING_MS)).toEqual([]);
  });

  it("ne dit rien si la table partage un plat, ou si un ami a choisi pour lui", () => {
    expect(stillChoosing(tab({ draft: { koffi1: { riz: 1 }, [SHARED]: { poisson: 1 } } }), "tel-koffi", NOW + 60_000)).toEqual([]);
    expect(stillChoosing(tab({ draft: { yao333: { riz: 1 } } }), "tel-koffi", NOW + 60_000)).toEqual([]);
  });

  it("au deuxième envoi, ne rien prendre est normal", () => {
    expect(stillChoosing(tab({ orderedAt: NOW, draft: { koffi1: { biere: 1 } } }), "tel-koffi", NOW + 1_000)).toEqual([]);
  });

  it("ne s'attend jamais soi-même", () => {
    expect(stillChoosing(tab({ guests: { koffi1: guest(1, "tel-koffi") } }), "tel-koffi", NOW)).toEqual([]);
  });
});

describe("la vie d'une addition", () => {
  it("un panier jamais envoyé s'oublie en 30 minutes, une addition en 4 heures", () => {
    expect(isAlive(tab(), NOW + DRAFT_IDLE_MS - 1)).toBe(true);
    expect(isAlive(tab(), NOW + DRAFT_IDLE_MS)).toBe(false);
    expect(isAlive(tab({ orderedAt: NOW }), NOW + TAB_IDLE_MS - 1)).toBe(true);
    expect(isAlive(tab({ orderedAt: NOW }), NOW + TAB_IDLE_MS)).toBe(false);
    expect(isAlive(tab({ status: "paid" }), NOW)).toBe(false);
  });

  it("sait reconnaître une table à laquelle personne n'a touché", () => {
    expect(isBlank(tab({ guests: {} }))).toBe(true);
    expect(isBlank(tab())).toBe(false);
    expect(isBlank(tab({ guests: {}, draft: { [SHARED]: { riz: 1 } } }))).toBe(false);
    expect(isBlank(tab({ guests: {}, orderedAt: NOW }))).toBe(false);
  });

  it("compte depuis le dernier geste, pas depuis le début : elle ne coupe jamais une table en plein repas", () => {
    const long = tab({ createdAt: NOW - 9 * 3_600_000, orderedAt: NOW - 5 * 3_600_000, touchedAt: NOW - 60_000 });
    expect(isAlive(long, NOW)).toBe(true);
  });

  it("nomme la deuxième addition d'une table, et réutilise un nom libéré", () => {
    expect(freeLabel("Table 4", [])).toBe("Table 4");
    expect(freeLabel("Table 4", ["Table 4"])).toBe("Table 4 bis");
    expect(freeLabel("Table 4", ["Table 4", "Table 4 bis"])).toBe("Table 4 ter");
    expect(freeLabel("Table 4", ["Table 4", "Table 4 bis", "Table 4 ter"])).toBe("Table 4 (4)");
    // La première est payée, la « bis » court encore : la suivante reprend le nom libre, jamais celui de la « bis ».
    expect(freeLabel("Table 4", ["Table 4 bis"])).toBe("Table 4");
  });

  it("ne montre à un inconnu que de quoi reconnaître ses amis", () => {
    expect(hintOf(tab({ total: 16_500, dishes: 6 }))).toEqual({ id: "addition", names: ["Koffi", "Yao"], people: 3, dishes: 6 });
  });
});

describe("le partage", () => {
  const order = (lines: Order["lines"], status: Order["status"] = "served") => ({ lines, status });

  it("compte les plats de chacun, et divise ce qui est à partager", () => {
    const parts = shares(tab(), [order([line("bissap", 1000, 1, "koffi1"), line("riz", 4000, 1, "awa222"), line("alloco", 1500, 1, "yao333")]), order([line("poisson", 6000, 1, SHARED)])]);
    expect(parts).toEqual([{ key: "koffi1", sum: 3000 }, { key: "awa222", sum: 6000 }, { key: "yao333", sum: 3500 }]);
  });

  it("tombe toujours juste, même quand ça ne se divise pas", () => {
    for (const total of [1000, 1001, 1002, 9999]) {
      const parts = shares(tab(), [order([line("poisson", total, 1, SHARED)])]);
      expect(parts.reduce((sum, part) => sum + part.sum, 0)).toBe(total);
    }
  });

  it("oublie les commandes refusées et annulées", () => {
    const parts = shares(tab(), [order([line("riz", 4000, 1, "koffi1")], "rejected"), order([line("eau", 500, 1, "koffi1")], "cancelled"), order([line("jus", 800, 1, "koffi1")], "new")]);
    expect(parts[0]).toEqual({ key: "koffi1", sum: 800 });
  });

  it("ce que le serveur a pris de vive voix est à tout le monde", () => {
    expect(shares(tab(), [order([line("biere", 3000, 1)])]).map((part) => part.sum)).toEqual([1000, 1000, 1000]);
    expect(shares(tab({ guests: {} }), [order([line("biere", 3000, 1)])])).toEqual([]);
  });

  it("en parts égales, le compte y est toujours", () => {
    expect(equalShare(16_500, 4)).toBe(4125);
    expect(equalShare(10_000, 3) * 3).toBeGreaterThanOrEqual(10_000);
    expect(equalShare(5000, 0)).toBe(5000);
  });

  it("réunit les mêmes plats pour la cuisine, en gardant pour qui", () => {
    const groups = groupLines([line("bissap", 1000, 1, "koffi1"), line("bissap", 1000, 2, "awa222"), { ...line("bissap", 1000, 1, "yao333"), added: true }]);
    expect(groups).toEqual([
      { itemId: "bissap", name: "bissap", quantity: 3, price: 1000, who: ["koffi1", "awa222"], added: false },
      { itemId: "bissap", name: "bissap", quantity: 1, price: 1000, who: ["yao333"], added: true },
    ]);
  });
});
