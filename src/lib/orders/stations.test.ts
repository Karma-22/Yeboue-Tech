import { describe, expect, it } from "vitest";
import type { Role } from "@/lib/db/types";
import { audienceOf, canMove, handlesTables, stationOf } from "./stations";

const team = (...roles: Role[]) => roles.map((role, index) => ({ userId: `${role}-${index}`, role }));

describe("le poste de chacun", () => {
  it("la cuisine est en cuisine, le propriétaire et le gérant font tout", () => {
    expect(stationOf("kitchen", { kitchen: true })).toBe("kitchen");
    expect(stationOf("owner", { kitchen: true })).toBe("all");
    expect(stationOf("manager", { kitchen: false })).toBe("all");
  });

  it("le serveur est en salle, sauf s'il n'y a personne en cuisine pour répondre", () => {
    expect(stationOf("waiter", { kitchen: true })).toBe("floor");
    expect(stationOf("waiter", { kitchen: false })).toBe("all");
  });
});

describe("les gestes permis", () => {
  it("la cuisine accepte, refuse, dit « Prête » et annule, mais ne sert pas", () => {
    for (const to of ["accepted", "rejected", "ready", "cancelled"] as const) expect(canMove("kitchen", to)).toBe(true);
    expect(canMove("kitchen", "served")).toBe(false);
  });

  it("la salle ne fait que servir", () => {
    expect(canMove("floor", "served")).toBe(true);
    for (const to of ["accepted", "rejected", "ready", "cancelled"] as const) expect(canMove("floor", to)).toBe(false);
  });

  it("le propriétaire fait tout", () => {
    for (const to of ["accepted", "rejected", "ready", "served", "cancelled"] as const) expect(canMove("all", to)).toBe(true);
  });

  it("la cuisine ne touche ni à l'argent ni aux tables", () => {
    expect(handlesTables("kitchen")).toBe(false);
    expect(handlesTables("floor")).toBe(true);
    expect(handlesTables("all")).toBe(true);
  });
});

describe("qui est prévenu", () => {
  it("une commande sonne en cuisine et chez les responsables, pas chez les serveurs", () => {
    expect([...audienceOf(team("owner", "manager", "waiter", "kitchen"), "kitchen")].sort()).toEqual(["kitchen-3", "manager-1", "owner-0"]);
  });

  it("sans personne en cuisine, une commande sonne chez tout le monde", () => {
    expect([...audienceOf(team("owner", "waiter", "waiter"), "kitchen")].sort()).toEqual(["owner-0", "waiter-1", "waiter-2"]);
  });

  it("« Prête » prévient les serveurs seulement", () => {
    expect([...audienceOf(team("owner", "manager", "waiter", "kitchen"), "floor")]).toEqual(["waiter-2"]);
  });

  it("sans serveur, « Prête » prévient le propriétaire et le gérant", () => {
    expect([...audienceOf(team("owner", "manager", "kitchen"), "floor")].sort()).toEqual(["manager-1", "owner-0"]);
  });
});
