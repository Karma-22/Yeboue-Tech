import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Aucune page privée ne doit lire la base avant d'avoir contrôlé qui la demande.
 *
 * Next.js calcule une page en même temps que son cadre (layout) : si seul le
 * cadre contrôle, la redirection part, mais les données de la page partent avec.
 * Ce test lit le code de chaque page et de chaque action, y compris celles qui
 * seront ajoutées plus tard.
 */

const APP = path.resolve(import.meta.dirname, "../../app");

const files = (folder: string, name: RegExp) =>
  readdirSync(path.join(APP, folder), { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => name.test(file))
    .map((file) => ({ file: `${folder}/${file}`, code: readFileSync(path.join(APP, folder, file), "utf8") }));

/** Le premier « await » d'une page : ce qu'elle fait avant tout le reste. Lire l'adresse demandée n'apprend rien à personne. */
function firstAwait(code: string): string {
  const body = code.slice(code.indexOf("export default async function"));
  const reads = body.replaceAll("await Promise.all([params, searchParams])", "");
  return [...reads.matchAll(/await (\w+)/g)].map((match) => match[1]).find((name) => name !== "params" && name !== "searchParams") ?? "";
}

/** Les fonctions qu'un fichier d'actions expose au navigateur, avec leur code. */
const actions = (code: string) =>
  code
    .split(/^export (?=async function )/m)
    .slice(1)
    .map((part) => ({ name: /async function (\w+)/.exec(part)?.[1] ?? "", body: part.split(/\n(?:async )?function |\nconst /)[0] }));

describe("les pages d'administration", () => {
  const pages = files("admin", /(^|\/)page\.tsx$/);

  it("sont bien trouvées", () => expect(pages.length).toBeGreaterThanOrEqual(6));

  it.each(pages)("$file contrôle le droit d'administrer avant de lire quoi que ce soit", ({ code }) => {
    expect(firstAwait(code)).toBe("requireAdmin");
  });

  it.each(files("admin", /route\.ts$/))("$file contrôle le droit d'administrer avant de rendre un fichier", ({ code }) => {
    expect(/export async function GET[\s\S]*?await (\w+)/.exec(code)?.[1]).toBe("requireAdmin");
  });

  it.each(files("admin", /actions\.ts$/).flatMap(({ file, code }) => actions(code).map((action) => ({ file, ...action }))))(
    "$file : l'action $name contrôle d'abord",
    ({ body }) => expect(/await (\w+)/.exec(body)?.[1]).toBe("requireAdmin"),
  );
});

describe("les pages du gérant", () => {
  const pages = files("app", /(^|\/)page\.tsx$/);

  it("sont bien trouvées", () => expect(pages.length).toBeGreaterThanOrEqual(10));

  it.each(pages)("$file contrôle la personne avant de lire quoi que ce soit", ({ code }) => {
    expect(firstAwait(code)).toMatch(/^require(User|Access)$/);
  });
});
