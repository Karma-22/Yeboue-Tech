// Fabrique le logo animé des e-mails : public/email/logo.gif
//
//   node scripts/email-logo.mjs
//
// Le dessin vient de la charte (public/brand/logo-full.svg). Chaque image est
// dessinée par sharp (installé avec Next.js), puis ffmpeg les assemble en GIF.
// Le GIF est la seule animation que toutes les messageries jouent : Gmail
// ignore les animations écrites en CSS.
//
// Le mouvement : le symbole fait un quart de tour, comme un repère de QR Code
// qu'on aligne ; l'assiette se pose avec un petit rebond, puis une onde en part.
// La première image est le logo complet : Outlook sur ordinateur n'affiche
// qu'elle. L'animation joue une seule fois et s'arrête sur le logo complet.

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "public", "email", "logo.gif");

// Les couleurs de la charte, et le blanc de la carte de l'e-mail sur laquelle le logo est posé.
const INK = "#14213D";
const EMBER = "#F2622E";
const IVORY = "#FAF6EF";
const CARD = "#FFFFFF";

// Le nom « Yéboué Tech », déjà en tracés dans le fichier de la charte.
const full = readFileSync(path.join(root, "public", "brand", "logo-full.svg"), "utf8");
const wordmark = (full.match(/<path[^>]*\/>/g) ?? []).join("");
if (!wordmark) throw new Error("Le nom n'a pas été trouvé dans public/brand/logo-full.svg.");

// Le logo fait 337 × 64 ; on laisse une marge de 12 autour. Dessiné en 480 px de large pour les écrans nets.
const VIEW = { x: -12, y: -12, width: 361, height: 88 };
const WIDTH = 480;
const HEIGHT = Math.round((WIDTH * VIEW.height) / VIEW.width);
const FPS = 25;
const DURATION = 2.8;

const clamp = (value) => Math.min(1, Math.max(0, value));
/** Avancement de 0 à 1 entre deux instants. */
const progress = (t, start, end) => clamp((t - start) / (end - start));
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const easeIn = (x) => x * x * x;
const easeOutBack = (x) => {
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
};

/** L'état du logo à l'instant t (en secondes). */
function state(t) {
  // 0 → 0,4 s : le logo complet, immobile.
  // 0,4 → 0,7 s : l'assiette se retire, le symbole se resserre.
  const retire = easeIn(progress(t, 0.4, 0.7));
  // 0,7 → 1,35 s : quart de tour, puis le symbole reprend sa taille avec un léger dépassement.
  const turn = easeInOut(progress(t, 0.7, 1.35));
  const regrow = easeOutBack(progress(t, 1.0, 1.45));
  // 1,25 → 1,75 s : l'assiette se pose, avec un petit rebond.
  const land = easeOutBack(progress(t, 1.25, 1.75));
  // 1,55 → 2,35 s : une onde part de l'assiette et s'efface.
  const wave = progress(t, 1.55, 2.35);

  const scale = t < 1.0 ? 1 - 0.1 * retire : 0.9 + 0.1 * regrow;
  const plate = t < 1.25 ? 9 * (1 - retire) : 9 * land;
  return {
    scale,
    rotation: 90 * turn,
    plate: Math.max(0, plate),
    wave: wave > 0 && wave < 1 ? { radius: 9 + 14 * wave, width: 3 * (1 - wave) + 0.4, opacity: 1 - wave } : null,
  };
}

function frame(t) {
  const { scale, rotation, plate, wave } = state(t);
  const ring =
    wave &&
    `<circle cx="32" cy="32" r="${wave.radius.toFixed(2)}" fill="none" stroke="${EMBER}" stroke-width="${wave.width.toFixed(2)}" opacity="${wave.opacity.toFixed(3)}" clip-path="url(#inner)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}" width="${WIDTH}" height="${HEIGHT}">
<defs><clipPath id="inner"><rect x="14" y="14" width="36" height="36" rx="9"/></clipPath></defs>
<rect x="${VIEW.x}" y="${VIEW.y}" width="${VIEW.width}" height="${VIEW.height}" fill="${CARD}"/>
<g transform="translate(32 32) rotate(${rotation.toFixed(2)}) scale(${scale.toFixed(4)}) translate(-32 -32)">
<rect x="4" y="4" width="56" height="56" rx="16" fill="${INK}"/>
<rect x="14" y="14" width="36" height="36" rx="9" fill="${IVORY}"/>
${ring || ""}
${plate > 0.05 ? `<circle cx="32" cy="32" r="${plate.toFixed(2)}" fill="${EMBER}"/>` : ""}
</g>
${wordmark}
</svg>`;
}

const work = mkdtempSync(path.join(os.tmpdir(), "logo-email-"));
try {
  const count = Math.round(DURATION * FPS);
  for (let index = 0; index <= count; index += 1) {
    const file = path.join(work, `f${String(index).padStart(3, "0")}.png`);
    await sharp(Buffer.from(frame(index / FPS))).png().toFile(file);
  }

  mkdirSync(path.dirname(output), { recursive: true });
  // Une palette calculée sur toutes les images, sans tramage : des aplats nets, comme la charte.
  // « -loop -1 » : l'animation joue une seule fois.
  const result = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-framerate",
      String(FPS),
      "-i",
      path.join(work, "f%03d.png"),
      "-vf",
      "split[a][b];[a]palettegen=max_colors=64:stats_mode=full[p];[b][p]paletteuse=dither=none",
      "-loop",
      "-1",
      output,
    ],
    { stdio: "inherit" },
  );
  if (result.status !== 0) throw new Error("ffmpeg n'a pas pu assembler le GIF (est-il installé ?).");
  console.log(`Logo animé créé : ${path.relative(root, output)} (${WIDTH} × ${HEIGHT} px, ${count + 1} images).`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
