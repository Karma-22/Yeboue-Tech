import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AUTH_INTRO_SCRIPT, AUTH_PAGES } from "./auth-intro";

/** Exécute le script comme le ferait le navigateur, et dit s'il a marqué la page. */
function marks(pathname: string, reducedMotion = false): boolean {
  const attributes = new Set<string>();
  const documentElement = { setAttribute: (name: string) => attributes.add(name) };
  const run = new Function("location", "matchMedia", "document", AUTH_INTRO_SCRIPT);
  run({ pathname }, () => ({ matches: reducedMotion }), { documentElement });
  return attributes.has("data-auth-intro");
}

describe("le premier chargement des pages de compte", () => {
  it("connaît chaque page de src/app/(acces) et src/app/(auth)", () => {
    const pages = ["(acces)", "(auth)"]
      .flatMap((group) =>
        readdirSync(path.resolve(import.meta.dirname, "../../app", group), { withFileTypes: true })
          .filter((entry) => entry.isDirectory())
          .map((entry) => entry.name),
      )
      .sort();
    expect([...AUTH_PAGES].sort()).toEqual(pages);
  });

  it("ne marque que les pages de compte", () => {
    expect(marks("/connexion")).toBe(true);
    expect(marks("/inscription")).toBe(true);
    expect(marks("/invitation/ab12cd")).toBe(true);
    expect(marks("/")).toBe(false);
    expect(marks("/app")).toBe(false);
    expect(marks("/connexion-rapide")).toBe(false);
    expect(marks("/le-palmier")).toBe(false);
  });

  it("ne marque rien si la personne a demandé moins d'animations", () => {
    expect(marks("/connexion", true)).toBe(false);
  });
});
