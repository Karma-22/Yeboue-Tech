// Fabrique les extraits de police de l'écran Apparence : public/fonts/apercu/<id>.woff2.
//
//   node scripts/font-specimens.mjs
//
// Chaque extrait ne contient que les lettres du nom de la police et de la phrase
// d'exemple : quelques Ko, pour que la liste entière reste légère. Google Fonts
// sait découper une police de cette façon (paramètre « text »).

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FONT_IDS, FONTS, SPECIMEN_TEXT } from "../src/config/fonts.ts";

const directory = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "fonts", "apercu");
mkdirSync(directory, { recursive: true });
const AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

// Le nom affiché n'est pas toujours celui de Google Fonts.
const GOOGLE_NAMES = { playwrite: "Playwrite FR Moderne" };

let total = 0;
for (const id of FONT_IDS) {
  const { name, files } = FONTS[id];
  const weights = files.map((file) => file.weight ?? "400");
  // La graisse des titres : 700 si la police l'a, sinon la sienne.
  const bold = weights.some((weight) => (weight.includes(" ") ? Number(weight.split(" ")[1]) >= 700 : weight === "700"));
  const weight = bold ? "700" : weights[0].split(" ")[0];
  const family = encodeURIComponent(GOOGLE_NAMES[id] ?? name).replace(/%20/g, "+");
  const letters = [...new Set(name + SPECIMEN_TEXT)].join("");
  const url = `https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent(letters)}`;
  const sheet = await fetch(url, { headers: { "User-Agent": AGENT } });
  const source = sheet.ok ? (await sheet.text()).match(/url\((https:[^)]+)\)/)?.[1] : null;
  if (!source) {
    console.error(`${name} : pas d'extrait (Google Fonts répond ${sheet.status})`);
    process.exitCode = 1;
    continue;
  }
  const bytes = Buffer.from(await (await fetch(source)).arrayBuffer());
  writeFileSync(path.join(directory, `${id}.woff2`), bytes);
  total += bytes.length;
  console.log(`${id.padEnd(18)} ${(bytes.length / 1024).toFixed(1)} Ko`);
}
console.log(`\n${FONT_IDS.length} extraits, ${Math.round(total / 1024)} Ko en tout.`);
