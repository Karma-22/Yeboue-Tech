/**
 * Les polices que le gérant peut choisir pour sa page (ARCHITECTURE.md §10.1).
 * Toutes sont libres et hébergées dans public/fonts ; le téléphone du client ne
 * télécharge que celles qui sont choisies. Pour en ajouter une :
 *
 *   node scripts/font.mjs "Nom" 400          la police
 *   node scripts/font-specimens.mjs          son extrait, pour la liste de l'écran Apparence
 */

/** Un fichier de police. */
export interface FontFile {
  /** Le nom à écrire dans `font-family`. */
  family: string;
  /** Le fichier, dans public/fonts. */
  file: string;
  /** « 400 », ou une plage pour une police variable : « 100 900 ». */
  weight?: string;
  style?: "normal" | "italic";
  /** Agrandit ou réduit le dessin, pour que toutes les polices paraissent de la même taille : « 112% ». */
  sizeAdjust?: string;
}

export const FONT_GROUPS = [
  { id: "moderne", name: "Modernes" },
  { id: "manuscrite", name: "Manuscrites" },
  { id: "elegante", name: "Élégantes" },
  { id: "affiche", name: "Affiche" },
  { id: "ronde", name: "Rondes" },
  { id: "machine", name: "Machine à écrire" },
] as const;
export type FontGroup = (typeof FONT_GROUPS)[number]["id"];

interface FontInfo {
  name: string;
  group: FontGroup;
  /** Se lit bien en petit : peut servir aux textes, et pas seulement aux titres. */
  text: boolean;
  /** La famille de secours, le temps que la police arrive. */
  fallback: "sans-serif" | "serif" | "cursive" | "monospace";
  files: Omit<FontFile, "family">[];
}

const font = (
  name: string,
  group: FontGroup,
  fallback: FontInfo["fallback"],
  files: (string | Omit<FontFile, "family">)[],
  options: { text?: boolean; size?: string } = {},
): FontInfo => ({
  name,
  group,
  fallback,
  text: options.text ?? false,
  files: files.map((file) => ({ ...(typeof file === "string" ? { file } : file), ...(options.size ? { sizeAdjust: options.size } : {}) })),
});

export const FONTS = {
  poppins: font("Poppins", "moderne", "sans-serif", ["poppins-400.woff2", { file: "poppins-700.woff2", weight: "700" }], { text: true, size: "96%" }),
  outfit: font("Outfit", "moderne", "sans-serif", [{ file: "outfit-var.woff2", weight: "100 900" }], { text: true }),
  "dm-sans": font("DM Sans", "moderne", "sans-serif", [{ file: "dm-sans-var.woff2", weight: "100 900" }], { text: true }),
  "space-grotesk": font("Space Grotesk", "moderne", "sans-serif", [{ file: "space-grotesk-var.woff2", weight: "300 700" }], { text: true }),

  "patrick-hand": font("Patrick Hand", "manuscrite", "cursive", ["patrick-hand-400.woff2"], { text: true, size: "108%" }),
  "indie-flower": font("Indie Flower", "manuscrite", "cursive", ["indie-flower-400.woff2"], { text: true }),
  caveat: font("Caveat", "manuscrite", "cursive", [{ file: "caveat-700.woff2", weight: "700" }], { size: "118%" }),
  "dancing-script": font("Dancing Script", "manuscrite", "cursive", [{ file: "dancing-script-var.woff2", weight: "400 700" }], { text: true, size: "112%" }),
  pacifico: font("Pacifico", "manuscrite", "cursive", ["pacifico-400.woff2"], { size: "92%" }),
  satisfy: font("Satisfy", "manuscrite", "cursive", ["satisfy-400.woff2"], { size: "106%" }),
  "great-vibes": font("Great Vibes", "manuscrite", "cursive", ["great-vibes-400.woff2"], { size: "122%" }),
  "kaushan-script": font("Kaushan Script", "manuscrite", "cursive", ["kaushan-script-400.woff2"]),
  yellowtail: font("Yellowtail", "manuscrite", "cursive", ["yellowtail-400.woff2"], { size: "106%" }),
  playwrite: font("Playwrite France", "manuscrite", "cursive", ["playwrite-fr-moderne-400.woff2"], { text: true, size: "82%" }),

  "playfair-display": font("Playfair Display", "elegante", "serif", [{ file: "playfair-display-var.woff2", weight: "400 900" }], { text: true }),
  lora: font("Lora", "elegante", "serif", [{ file: "lora-var.woff2", weight: "400 700" }], { text: true }),
  cormorant: font(
    "Cormorant Garamond",
    "elegante",
    "serif",
    [{ file: "cormorant-garamond-500.woff2", weight: "500" }, { file: "cormorant-garamond-700.woff2", weight: "700" }],
    { text: true, size: "116%" },
  ),
  cinzel: font("Cinzel", "elegante", "serif", [{ file: "cinzel-var.woff2", weight: "400 900" }], { size: "94%" }),
  marcellus: font("Marcellus", "elegante", "serif", ["marcellus-400.woff2"], { text: true }),
  "abril-fatface": font("Abril Fatface", "elegante", "serif", ["abril-fatface-400.woff2"]),

  "alfa-slab": font("Alfa Slab One", "affiche", "serif", ["alfa-slab-one-400.woff2"], { size: "94%" }),
  anton: font("Anton", "affiche", "sans-serif", ["anton-400.woff2"]),
  "bebas-neue": font("Bebas Neue", "affiche", "sans-serif", ["bebas-neue-400.woff2"], { size: "112%" }),
  "lilita-one": font("Lilita One", "affiche", "sans-serif", ["lilita-one-400.woff2"]),
  righteous: font("Righteous", "affiche", "sans-serif", ["righteous-400.woff2"]),
  "bowlby-one": font("Bowlby One", "affiche", "sans-serif", ["bowlby-one-400.woff2"], { size: "84%" }),
  caprasimo: font("Caprasimo", "affiche", "serif", ["caprasimo-400.woff2"], { size: "96%" }),
  "amatic-sc": font("Amatic SC", "affiche", "cursive", [{ file: "amatic-sc-700.woff2", weight: "700" }], { size: "130%" }),

  quicksand: font("Quicksand", "ronde", "sans-serif", [{ file: "quicksand-var.woff2", weight: "300 700" }], { text: true }),
  fredoka: font("Fredoka", "ronde", "sans-serif", [{ file: "fredoka-var.woff2", weight: "300 700" }], { text: true }),
  "baloo-2": font("Baloo 2", "ronde", "sans-serif", [{ file: "baloo-2-var.woff2", weight: "400 800" }], { text: true, size: "106%" }),

  "courier-prime": font(
    "Courier Prime",
    "machine",
    "monospace",
    ["courier-prime-400.woff2", { file: "courier-prime-700.woff2", weight: "700" }],
    { text: true, size: "96%" },
  ),
} as const satisfies Record<string, FontInfo>;

export type FontId = keyof typeof FONTS;
export const FONT_IDS = Object.keys(FONTS) as [FontId, ...FontId[]];

/**
 * La largeur moyenne d'une lettre, par rapport à sa taille : [minuscules, capitales]. Un modèle s'en
 * sert pour écrire un très long nom un peu plus petit, plutôt que de le couper (src/templates/kit/text.ts).
 */
export const FONT_WIDTHS: Record<FontId, [number, number]> = {
  poppins: [0.56, 0.59],
  outfit: [0.52, 0.62],
  "dm-sans": [0.54, 0.61],
  "space-grotesk": [0.52, 0.58],
  "patrick-hand": [0.43, 0.48],
  "indie-flower": [0.45, 0.49],
  caveat: [0.43, 0.6],
  "dancing-script": [0.44, 0.67],
  pacifico: [0.43, 0.72],
  satisfy: [0.45, 0.6],
  "great-vibes": [0.44, 1.1],
  "kaushan-script": [0.44, 0.62],
  yellowtail: [0.42, 0.66],
  playwrite: [0.46, 0.67],
  "playfair-display": [0.52, 0.64],
  lora: [0.53, 0.65],
  cormorant: [0.5, 0.71],
  cinzel: [0.57, 0.62],
  marcellus: [0.48, 0.57],
  "abril-fatface": [0.53, 0.63],
  "alfa-slab": [0.56, 0.7],
  anton: [0.45, 0.46],
  "bebas-neue": [0.42, 0.42],
  "lilita-one": [0.48, 0.57],
  righteous: [0.51, 0.61],
  "bowlby-one": [0.57, 0.6],
  caprasimo: [0.54, 0.68],
  "amatic-sc": [0.4, 0.4],
  quicksand: [0.54, 0.59],
  fredoka: [0.5, 0.59],
  "baloo-2": [0.53, 0.6],
  "courier-prime": [0.58, 0.58],
};

/**
 * Le nom sous lequel une police choisie est connue de la page. Préfixé, pour ne
 * jamais se confondre avec la même police apportée par un modèle, à une autre taille.
 */
export const fontFamily = (id: FontId) => `yt-${id}`;

/** Ce qu'on écrit dans `font-family`. */
export const fontStack = (id: FontId) => `"${fontFamily(id)}", ${FONTS[id].fallback}`;

/** Les fichiers d'une police choisie. */
export function fontFiles(id: FontId): FontFile[] {
  return FONTS[id].files.map((file) => ({ ...file, family: fontFamily(id) }));
}

/** Le petit extrait qui montre la police dans la liste : juste les lettres de sa phrase d'exemple. */
export const SPECIMEN_TEXT = "Poulet braisé 4 500 F";
export const specimenFile = (id: FontId) => `apercu/${id}.woff2`;
