import type { NewProspect } from "@/lib/db/crm";
import { normalizePhone } from "@/lib/utils/phone";

const CELLS = /[;|\u0009]/;
const LINES = /\u000D?\u000A/;

/*
 * Une liste de restaurants collée d'un coup : une ligne chacun, séparés par
 * « ; », une tabulation (copié d'un tableur) ou « | ». Le numéro se reconnaît
 * tout seul, où qu'il soit ; le premier texte est le nom, le second le quartier,
 * le troisième la personne à contacter. Pur : il se teste.
 */
export function readProspectLines(text: string): { list: NewProspect[]; unreadable: number } {
  const list: NewProspect[] = [];
  let unreadable = 0;
  for (const line of text.split(LINES)) {
    if (line.trim() === "") continue;
    const cells = line.split(CELLS).map((cell) => cell.trim());
    const phoneAt = cells.findIndex((cell) => normalizePhone(cell) !== null);
    const words = cells.filter((cell, index) => cell !== "" && index !== phoneAt);
    if (words.length === 0) {
      unreadable += 1;
      continue;
    }
    list.push({
      name: words[0].slice(0, 80),
      district: (words[1] ?? "").slice(0, 40),
      contact: (words[2] ?? "").slice(0, 60),
      phone: phoneAt >= 0 ? (normalizePhone(cells[phoneAt]) ?? "") : "",
      note: words.slice(3).join(" ; ").slice(0, 500),
    });
  }
  return { list, unreadable };
}
