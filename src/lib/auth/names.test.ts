import { describe, expect, it } from "vitest";
import { splitName } from "./names";

describe("splitName", () => {
  it("prend le premier mot pour le prénom, le reste pour le nom", () => {
    expect(splitName("Awa Marie Koné")).toEqual({ firstName: "Awa", lastName: "Marie Koné" });
  });

  it("coupe sur les espaces, jamais sur une lettre", () => {
    expect(splitName("Jules Kouassi")).toEqual({ firstName: "Jules", lastName: "Kouassi" });
  });

  it("supporte les espaces en trop", () => {
    expect(splitName("  Ange   Yéboué ")).toEqual({ firstName: "Ange", lastName: "Yéboué" });
  });

  it("supporte un seul mot, ou rien", () => {
    expect(splitName("Ange")).toEqual({ firstName: "Ange", lastName: "" });
    expect(splitName("")).toEqual({ firstName: "", lastName: "" });
    expect(splitName(undefined)).toEqual({ firstName: "", lastName: "" });
  });
});
