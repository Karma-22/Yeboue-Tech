import { describe, expect, it } from "vitest";
import { alarmMessage, findDrops, WATCHED } from "./watch";

describe("findDrops", () => {
  it("ne dit rien quand les chiffres montent ou restent stables", () => {
    expect(findDrops({ orders: 10, items: 100 }, { orders: 12, items: 100 })).toEqual([]);
  });

  it("alerte à la moindre baisse de ce que le site n'efface jamais", () => {
    expect(findDrops({ orders: 10 }, { orders: 9 })).toEqual([{ collection: "orders", before: 10, after: 9 }]);
    expect(findDrops({ establishments: 3 }, { establishments: 0 })).toEqual([
      { collection: "establishments", before: 3, after: 0 },
    ]);
  });

  it("laisse passer les suppressions ordinaires des gérants", () => {
    // Une catégorie de 40 plats effacée d'un coup : c'est normal.
    expect(findDrops({ items: 120 }, { items: 80 })).toEqual([]);
    // Sur une grosse base, 30 % de baisse en 5 minutes passe encore.
    expect(findDrops({ items: 1000 }, { items: 700 })).toEqual([]);
  });

  it("alerte quand les plats ou les tables chutent d'un coup", () => {
    expect(findDrops({ items: 120 }, { items: 0 })).toEqual([{ collection: "items", before: 120, after: 0 }]);
    expect(findDrops({ items: 1000 }, { items: 600 })).toEqual([{ collection: "items", before: 1000, after: 600 }]);
  });

  it("ignore une collection sans comptage précédent", () => {
    expect(findDrops({}, { orders: 0 })).toEqual([]);
  });

  it("surveille toutes les collections que le site remplit", () => {
    expect(Object.keys(WATCHED).sort()).toEqual(
      [
        ...["adminLogs", "categories", "establishments", "helpRequests", "items", "members", "orders", "paymentClaims", "payments", "prospects"],
        ...["reviews", "slugs", "stats", "tables", "tabs", "users", "zones"],
      ].sort(),
    );
  });
});

describe("alarmMessage", () => {
  it("dit en français ce qui a disparu et quoi faire", () => {
    const text = alarmMessage([{ collection: "orders", before: 340, after: 2 }], "https://exemple.test");
    expect(text).toContain("commandes : 340 → 2");
    expect(text).toContain("verrouillée");
    expect(text).toContain("https://exemple.test");
  });
});
