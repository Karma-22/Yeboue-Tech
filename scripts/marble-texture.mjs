/**
 * Fabrique la pierre du modèle Marbre : public/textures/marbre.webp.
 *
 * Ce n'est pas une photo mais un pochoir : seule sa transparence compte. Le
 * modèle le pose en masque sur la couleur de son texte, si bien que les veines
 * prennent n'importe quelle couleur choisie par le gérant.
 *
 * À relancer seulement pour changer le dessin de la pierre :
 *   node scripts/marble-texture.mjs
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const [WIDTH, HEIGHT] = [720, 1120];

// Un hasard qui donne toujours la même pierre.
function random(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const step = (a, b, v) => smooth(Math.min(1, Math.max(0, (v - a) / (b - a))));

function noise(x, y, seed) {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [smooth(x - ix), smooth(y - iy)];
  const top = random(ix, iy, seed) * (1 - u) + random(ix + 1, iy, seed) * u;
  const bottom = random(ix, iy + 1, seed) * (1 - u) + random(ix + 1, iy + 1, seed) * u;
  return (top * (1 - v) + bottom * v) * 2 - 1;
}
function layers(x, y, seed, octaves) {
  let [sum, size, total] = [0, 1, 0];
  for (let octave = 0; octave < octaves; octave += 1) {
    sum += noise(x * 2 ** octave, y * 2 ** octave, seed + octave * 17) * size;
    total += size;
    size *= 0.52;
  }
  return sum / total;
}

/** Une veine : là où un relief passe par zéro. Plus `thin` est petit, plus elle est fine. */
function vein(x, y, seed, frequency, twist, thin) {
  const wx = layers(x * 1.6, y * 1.6, seed + 1, 5) * twist;
  const wy = layers(x * 1.6 + 5.2, y * 1.6 + 1.3, seed + 2, 5) * twist;
  const n = Math.abs(layers(x * frequency + wx, y * frequency + wy, seed, 4));
  return 1 - step(0, thin, n);
}

const pixels = Buffer.alloc(WIDTH * HEIGHT * 4, 255);
for (let py = 0; py < HEIGHT; py += 1) {
  for (let px = 0; px < WIDTH; px += 1) {
    // Les veines descendent en biais : on tourne un peu le repère avant de dessiner.
    const [cx, cy] = [px / WIDTH, py / WIDTH];
    const x = cx * 0.8 + cy * 0.6;
    const y = (cy * 0.8 - cx * 0.6) * 0.5;
    const fade = step(-0.45, 0.35, layers(x * 1.5, y * 1.5, 90, 3));
    const fine = step(-0.3, 0.4, layers(x * 2.2 + 3, y * 2.2, 120, 3));
    const wide = vein(x, y, 101, 1.5, 0.95, 0.24) * 0.3 * fade;
    const core = vein(x, y, 101, 1.5, 0.95, 0.034) * 0.8 * (0.3 + 0.7 * fade);
    const second = vein(x, y, 203, 2.6, 1.2, 0.03) * 0.5 * fine;
    const hair = vein(x, y, 307, 4.6, 1.4, 0.02) * 0.26 * fine * fade;
    const haze = step(-0.15, 0.8, layers(x * 1.7, y * 1.7, 40, 4)) * 0.16;
    const value = Math.min(1, Math.max(wide + haze, core, second, hair));
    pixels[(py * WIDTH + px) * 4 + 3] = Math.round(value * 255);
  }
}

mkdirSync("public/textures", { recursive: true });
const info = await sharp(pixels, { raw: { width: WIDTH, height: HEIGHT, channels: 4 } })
  .webp({ quality: 10, alphaQuality: 72, effort: 6 })
  .toFile("public/textures/marbre.webp");
console.log(`public/textures/marbre.webp : ${info.width} × ${info.height}, ${Math.round(info.size / 1024)} Ko`);
