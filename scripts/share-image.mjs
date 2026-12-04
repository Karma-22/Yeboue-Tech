// Fabrique l'image qui accompagne un lien du site partagé sur WhatsApp, Facebook ou ailleurs :
// src/app/opengraph-image.png (1200 × 630).
//
//   node scripts/share-image.mjs
//
// Chrome dessine une petite page aux couleurs et aux polices de la charte, puis
// la photographie. Il faut Chrome installé, et Internet pour la police.

import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "src", "app", "opengraph-image.png");
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
const chromePath = CHROME.find((candidate) => {
  try {
    readFileSync(candidate);
    return true;
  } catch {
    return false;
  }
});
if (!chromePath) {
  console.error("\nChrome est introuvable.\n");
  process.exit(1);
}

// Les couleurs de la charte (Yeboue-Tech-charte/charte.md).
const INK = "#14213D";
const EMBER = "#F2622E";
const IVORY = "#FAF6EF";
const logo = readFileSync(path.join(root, "public", "brand", "logo-full-light.svg"), "utf8");
const mark = readFileSync(path.join(root, "public", "brand", "logo-mark.svg"), "utf8");

const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700&family=Hanken+Grotesk:wght@500&display=block" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:${INK};color:${IVORY};font-family:"Hanken Grotesk",sans-serif;position:relative}
.logo{position:absolute;left:80px;top:72px;width:330px}
.logo svg{width:100%;height:auto;display:block}
h1{position:absolute;left:80px;top:180px;width:820px;font:700 76px/1.02 "Bricolage Grotesque",sans-serif;letter-spacing:-0.025em}
h1 span{color:${EMBER}}
p{position:absolute;left:80px;bottom:70px;font-size:28px;color:#C5CBD8}
/* Le repère du QR Code, le motif de la marque, qui sort du cadre comme sur le site. */
.mark{position:absolute;right:-120px;bottom:-120px;width:520px;opacity:.95}
.mark svg{width:100%;height:auto;display:block}
</style></head><body>
<div class="logo">${logo}</div>
<h1>Votre carte en ligne,<br>votre <span>QR Code</span><br>sur les tables.</h1>
<p>Restaurants, maquis, bars, hôtels · Abidjan</p>
<div class="mark">${mark}</div>
</body></html>`;

const folder = mkdtempSync(path.join(os.tmpdir(), "yt-partage-"));
const page = path.join(folder, "image.html");
writeFileSync(page, html);
const chrome = spawn(chromePath, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--force-device-scale-factor=1",
  "--window-size=1200,630",
  "--virtual-time-budget=8000",
  `--user-data-dir=${path.join(folder, "profil")}`,
  `--screenshot=${output}`,
  `file:///${page.replaceAll("\\", "/")}`,
]);
chrome.on("exit", (code) => {
  rmSync(folder, { recursive: true, force: true });
  if (code === 0) console.log(`\nImage écrite : ${path.relative(root, output)}\n`);
  else console.error(`\nChrome s'est arrêté (code ${code}).\n`);
  process.exit(code ?? 1);
});
