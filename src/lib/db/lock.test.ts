import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Le verrou de la base ne protège que si chaque fonction qui écrit le vérifie
 * (REPONSES.md, section J). Ce test relit le dossier et refuse toute fonction
 * exportée qui écrit, directement ou par une fonction voisine, sans commencer par
 * `assertWritable()`. Il protège surtout les fonctions ajoutées plus tard.
 */

const DIR = path.resolve(import.meta.dirname);
/** core.ts porte le verrou ; system.ts est l'alarme elle-même, qui doit pouvoir écrire quand tout est verrouillé. */
const EXEMPT = new Set(["core.ts", "system.ts"]);
const WRITES = /\.(set|update|create|delete|add)\(|\.commit\(\)|runTransaction\(|bulkWriter\(/;

interface Fn {
  name: string;
  exported: boolean;
  body: string;
}

/** Découpe un fichier en fonctions de premier niveau : de leur déclaration à la première ligne « } ». */
function functionsOf(source: string): Fn[] {
  const lines = source.split(/\r?\n/);
  const found: Fn[] = [];
  lines.forEach((line, index) => {
    const match = /^(export )?(async )?function (\w+)/.exec(line);
    if (!match) return;
    const end = lines.findIndex((other, at) => at > index && other.startsWith("}"));
    found.push({ name: match[3], exported: Boolean(match[1]), body: lines.slice(index, end + 1).join("\n") });
  });
  return found;
}

const files = readdirSync(DIR).filter((file) => file.endsWith(".ts") && !file.includes(".test.") && !EXEMPT.has(file));

describe("le verrou de la base", () => {
  it.each(files)("%s : chaque fonction qui écrit vérifie le verrou", (file) => {
    const fns = functionsOf(readFileSync(path.join(DIR, file), "utf8"));
    const writers = new Set(fns.filter((fn) => WRITES.test(fn.body)).map((fn) => fn.name));
    // Une fonction qui en appelle une autre qui écrit écrit aussi.
    for (let changed = true; changed; ) {
      changed = false;
      for (const fn of fns) {
        if (writers.has(fn.name)) continue;
        if ([...writers].some((writer) => new RegExp(`\\b${writer}\\(`).test(fn.body))) {
          writers.add(fn.name);
          changed = true;
        }
      }
    }
    const unguarded = fns
      .filter((fn) => fn.exported && writers.has(fn.name) && !fn.body.includes("await assertWritable();"))
      .map((fn) => fn.name);
    expect(unguarded).toEqual([]);
  });
});
