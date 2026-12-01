import { describe, expect, it } from "vitest";
import { pagePath, publicUrl } from "@/config/site";
import { randomId } from "@/lib/utils/id";
import { findTable, newTableCode, tableRef } from "./table-code";

const TABLES = [
  { id: "a", number: 7, code: "k3f9x2" },
  { id: "b", number: 12, code: "abcdef" },
  // Créée avant les codes.
  { id: "c", number: 13 },
];

describe("le code d'une table", () => {
  it("a six caractères qui ne se confondent pas, et ne se répète pas", () => {
    const codes = Array.from({ length: 3000 }, newTableCode);
    for (const code of codes) expect(code).toMatch(/^[abcdefghjkmnpqrstuvwxyz2-9]{6}$/);
    expect(new Set(codes).size).toBe(codes.length);
    // Chaque caractère sort à peu près aussi souvent que les autres.
    const counts = new Map<string, number>();
    for (const char of codes.join("")) counts.set(char, (counts.get(char) ?? 0) + 1);
    expect(counts.size).toBe(31);
    expect(Math.min(...counts.values())).toBeGreaterThan(400);
  });

  it("retrouve la table, et seulement avec son code", () => {
    expect(findTable(TABLES, "7-k3f9x2")?.id).toBe("a");
    expect(findTable(TABLES, "12-abcdef")?.id).toBe("b");
    for (const wrong of ["7", "7-", "7-k3f9x3", "12-k3f9x2", "8-k3f9x2", "7-K3F9X2", "7-k3f9x2x", "07-k3f9x2 ", "", "undefined"]) {
      expect(findTable(TABLES, wrong), wrong).toBeNull();
    }
  });

  it("une table sans code ne reçoit pas de commande, quoi qu'on tape", () => {
    for (const ref of ["13", "13-undefi", "13-000000", "13-null"]) expect(findTable(TABLES, ref), ref).toBeNull();
  });

  it("est dans l'adresse du QR Code", () => {
    expect(tableRef(TABLES[0])).toBe("7-k3f9x2");
    expect(pagePath("le-palmier", TABLES[0])).toBe("/le-palmier/t/7-k3f9x2");
    expect(pagePath("le-palmier")).toBe("/le-palmier");
    expect(publicUrl("le-palmier", TABLES[0])).toMatch(/\/le-palmier\/t\/7-k3f9x2$/);
  });
});

describe("le numéro d'un envoi", () => {
  it("est un identifiant UUID, jamais deux fois le même", () => {
    const ids = Array.from({ length: 500 }, randomId);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
