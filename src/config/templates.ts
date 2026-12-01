import type { Gradient, GradientPart, ThemeColors } from "@/lib/theme/types";
import { accentTheme, mix } from "@/lib/utils/color";

/**
 * Les modèles de page d'établissement. Ce fichier décrit chaque modèle ; son
 * dessin est dans src/templates. La feuille de route est dans TEMPLATES.md, à
 * la racine du dépôt.
 */

/** Les familles : elles servent à s'y retrouver quand on choisit un modèle. */
export const TEMPLATE_FAMILIES = [
  { id: "rue", name: "La rue et le quartier" },
  { id: "tables", name: "Les tables" },
  { id: "pouce", name: "Sur le pouce" },
  { id: "nuit", name: "La nuit" },
  { id: "douceurs", name: "Cafés et douceurs" },
  { id: "sejour", name: "Hôtels et résidences" },
  { id: "partis-pris", name: "Partis pris" },
] as const;
export type TemplateFamily = (typeof TEMPLATE_FAMILIES)[number]["id"];

/** Dans l'ordre de leur numéro (TEMPLATES.md). Un modèle s'ajoute ici quand il est terminé. */
export const TEMPLATE_IDS = [
  "braise",
  "ardoise",
  "table-dhote",
  "comptoir",
  "palace",
  "magazine",
  "epure",
  "marche",
  "carnet",
  "vitrine",
  "gbaka",
  "enseigne",
  "pagne",
  "garba",
  "guirlande",
  "ecolier",
  "stade",
  "marbre",
  "crepuscule",
  "clef",
] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export function isTemplateId(value: string): value is TemplateId {
  return (TEMPLATE_IDS as readonly string[]).includes(value);
}

export interface TemplateInfo {
  id: TemplateId;
  /** Son numéro dans TEMPLATES.md. */
  number: number;
  name: string;
  /** Ce qui le distingue, en une phrase. */
  description: string;
  /** Pour qui il est pensé d'abord. Tous restent utilisables par tous. */
  suits: string;
  family: TemplateFamily;
  /** La couleur qui le montre sous son meilleur jour : celle de sa vignette. Le gérant garde la sienne. */
  accent: string;
  /**
   * Les couleurs que le modèle tire de la couleur principale. Sa présence dit que le modèle est
   * converti : fond, cartes, texte, dégradés et polices se changent (ARCHITECTURE.md §10.1).
   */
  palette?: (accent: string) => ThemeColors;
  /** Les dégradés du modèle, tant que le gérant n'en a pas choisi. */
  gradients?: (accent: string) => Partial<Record<GradientPart, Gradient>>;
}

/** Les couleurs proposées d'emblée. Le gérant peut aussi saisir la sienne. */
export const ACCENT_PRESETS = [
  { name: "Braise", value: "#F2622E" },
  { name: "Piment", value: "#D7263D" },
  { name: "Safran", value: "#E8A317" },
  { name: "Feuille", value: "#2E7D4F" },
  { name: "Lagune", value: "#0E7C86" },
  { name: "Indigo", value: "#3D4EAC" },
  { name: "Prune", value: "#7A2E63" },
  { name: "Rose", value: "#D6457E" },
  { name: "Cacao", value: "#6B4226" },
  { name: "Encre", value: "#14213D" },
] as const;

export const DEFAULT_ACCENT = ACCENT_PRESETS[0].value;

/** La couleur conseillée d'un modèle se choisit parmi celles proposées aux gérants. */
function accent(name: (typeof ACCENT_PRESETS)[number]["name"]): string {
  return ACCENT_PRESETS.find((preset) => preset.name === name)?.value ?? DEFAULT_ACCENT;
}
const BRAISE = accent("Braise");
const PIMENT = accent("Piment");
const SAFRAN = accent("Safran");
const FEUILLE = accent("Feuille");
const LAGUNE = accent("Lagune");
const INDIGO = accent("Indigo");
const PRUNE = accent("Prune");

export const TEMPLATES: Record<TemplateId, TemplateInfo> = {
  braise: {
    id: "braise",
    number: 1,
    name: "Braise",
    description: "Le gril : une grille qui se lève, de grandes photos, le prix planté sur un drapeau.",
    suits: "Restaurants et maquis qui ont de belles photos",
    family: "tables",
    accent: BRAISE,
    // Le charbon en haut, le papier du grilladin en dessous, la moutarde pour les détails.
    palette: (accent) => ({
      banner: mix(accent, "#15100D", 0.16),
      page: mix(accent, "#FFFBF3", 0.14),
      card: mix(accent, "#FFFEFB", 0.03),
      text: mix(accent, "#15100D", 0.12),
      second: mix(accent, "#E9B23B", 0.16),
    }),
  },
  ardoise: {
    id: "ardoise",
    number: 2,
    name: "Ardoise",
    description: "Le tableau noir du maquis : la craie écrit, l'éponge passe, la photo tient par deux aimants.",
    suits: "Maquis et grillades",
    family: "rue",
    accent: BRAISE,
    palette: () => ({ banner: "#6B4527", page: "#1F2725", card: "#F4F1E8", text: "#EFEBDF", second: "#EBCB6B" }),
  },
  "table-dhote": {
    id: "table-dhote",
    number: 3,
    name: "Table d'hôte",
    description: "La carte reliée qui s'ouvre comme un livret, les plats en médaillon.",
    suits: "Restaurants de table",
    family: "tables",
    accent: PIMENT,
    palette: (accent) => ({ banner: mix(accent, "#2A1411", 0.3), page: "#E9DEC8", card: "#FAF5E9", text: "#2A2118", second: "#B08D4F" }),
  },
  comptoir: {
    id: "comptoir",
    number: 4,
    name: "Comptoir",
    description: "Le bar, la nuit : les verres pendent, glissent sur le zinc, et chaque prix est un sous-verre.",
    suits: "Bars et lounges",
    family: "nuit",
    accent: BRAISE,
    palette: (accent) => ({ banner: mix(accent, "#241611", 0.1), page: "#17110E", card: "#2A1E18", text: "#F7EBDC", second: "#D6A552" }),
  },
  palace: {
    id: "palace",
    number: 5,
    name: "Palace",
    description: "Les portes du palace s'ouvrent ; l'aiguille de l'ascenseur indique l'étage.",
    suits: "Hôtels",
    family: "sejour",
    accent: PRUNE,
    palette: (accent) => ({ banner: mix(accent, "#17110C", 0.24), page: "#F4F0E8", card: "#FFFDF8", text: "#1E1B16", second: "#B8934F" }),
  },
  magazine: {
    id: "magazine",
    number: 6,
    name: "Magazine",
    description: "Une vraie revue : les pages se feuillettent, la couverture a ses titres et son code-barres.",
    suits: "Tables qui veulent raconter leur cuisine",
    family: "partis-pris",
    accent: PIMENT,
    palette: () => ({ banner: "#141312", page: "#F8F5EE", card: "#FFFFFF", text: "#141312", second: "#E6DAC3" }),
  },
  epure: {
    id: "epure",
    number: 7,
    name: "Épure",
    description: "Le plan d'architecte : du papier quadrillé, et le prix de chaque plat est sa cote.",
    suits: "Cartes longues, ou sans photos",
    family: "partis-pris",
    accent: BRAISE,
    palette: () => ({ banner: "#1C3557", page: "#F6F7F2", card: "#FFFFFF", text: "#1C3557", second: "#C8D3DF" }),
  },
  marche: {
    id: "marche",
    number: 8,
    name: "Marché",
    description: "Le marché : les légumes tombent dans la caisse, roulent le long des titres, et le prix est sur son ardoise.",
    suits: "Restauration rapide et cuisine de rue",
    family: "pouce",
    accent: BRAISE,
    palette: (accent) => ({ banner: accent, page: "#FFF5DF", card: "#FFFFFF", text: "#1B1512", second: "#F3C43B" }),
  },
  carnet: {
    id: "carnet",
    number: 9,
    name: "Carnet",
    description: "Le ticket de caisse : il sort de l'imprimante, ligne après ligne, avec ses photos et son tampon.",
    suits: "Cafés, snacks, résidences",
    family: "douceurs",
    accent: PIMENT,
    palette: () => ({ banner: "#1A1A1A", page: "#D9D4C7", card: "#FFFEF9", text: "#1A1A1A", second: "#1A1A1A" }),
  },
  vitrine: {
    id: "vitrine",
    number: 10,
    name: "Vitrine",
    description: "La devanture : le nom peint sur la vitre, les plats en plein écran derrière un store qui s'ouvre.",
    suits: "Cartes courtes aux photos fortes",
    family: "partis-pris",
    accent: FEUILLE,
    palette: (accent) => ({ banner: mix(accent, "#14211C", 0.1), page: "#E7DFCF", card: "#FBF7EC", text: "#1D1B17", second: "#D9B45B" }),
  },
  gbaka: {
    id: "gbaka",
    number: 11,
    name: "Gbaka",
    description: "La carrosserie peinte du minibus : ses bandes, son slogan, ses vitres.",
    suits: "Maquis, cuisine de rue",
    family: "rue",
    accent: SAFRAN,
    palette: (accent) => ({ banner: "#262B33", page: mix(accent, "#FAF6EF", 0.12), card: "#F6F3EA", text: "#101826", second: "#E9E4D6" }),
  },
  enseigne: {
    id: "enseigne",
    number: 12,
    name: "Enseigne",
    description: "L'enseigne peinte à la main : lettres à ombre portée, prix en étoile.",
    suits: "Maquis, grillades, petits restaurants",
    family: "rue",
    accent: PIMENT,
    palette: (accent) => ({ banner: accent, page: "#E7D9B6", card: "#FFF4D6", text: "#17202B", second: "#FFF4D6" }),
  },
  pagne: {
    id: "pagne",
    number: 13,
    name: "Pagne",
    description: "Le wax : des motifs dessinés dans votre couleur, des cartes cousues.",
    suits: "Cuisine ivoirienne, traiteurs",
    family: "rue",
    accent: INDIGO,
    palette: (accent) => ({ banner: accent, page: "#EFE5CC", card: "#FBF3DF", text: "#17202B", second: accentTheme(accent).companion }),
  },
  garba: {
    id: "garba",
    number: 14,
    name: "Garba",
    description: "Le garbadrome : de grandes assiettes rondes, le prix sur une pastille.",
    suits: "Garbadromes, cantines, cuisine du midi",
    family: "rue",
    accent: FEUILLE,
    palette: (accent) => ({ banner: accent, page: "#FFFAF0", card: "#FFF7E6", text: "#1D2430", second: "#1D2430" }),
  },
  guirlande: {
    id: "guirlande",
    number: 15,
    name: "Guirlande",
    description: "Le marché de nuit : une guirlande d'ampoules, des étals à auvent rayé.",
    suits: "Allocodromes, maquis du soir, grillades",
    family: "rue",
    accent: LAGUNE,
    palette: () => ({ banner: "#141A2C", page: "#111728", card: "#1B2132", text: "#FFF5E0", second: "#FFD9A0" }),
  },
  ecolier: {
    id: "ecolier",
    number: 16,
    name: "Écolier",
    description: "Le cahier d'écolier : la carte écrite à l'encre bleue, les prix entourés en rouge.",
    suits: "Cantines, snacks, petits maquis",
    family: "rue",
    accent: PRUNE,
    palette: (accent) => ({ banner: accent, page: mix(accent, "#FAF6EF", 0.12), card: "#FBFAF2", text: "#1D3C9C", second: "#D42F33" }),
  },
  stade: {
    id: "stade",
    number: 17,
    name: "Stade",
    description: "Le jour de match : un tableau à volets, la pelouse, un numéro de maillot par article.",
    suits: "Maquis et bars qui diffusent les matchs",
    family: "rue",
    accent: BRAISE,
    palette: (accent) => ({ banner: accent, page: "#0E3A2B", card: "#0B0F14", text: "#FFFFFF", second: "#FFD166" }),
  },
  marbre: {
    id: "marbre",
    number: 22,
    name: "Marbre",
    description: "La table de marbre : des dalles veinées, serties d'un filet de laiton.",
    suits: "Restaurants haut de gamme, steakhouses",
    family: "tables",
    accent: FEUILLE,
    palette: (accent) => ({ banner: mix(accent, "#101312", 0.16), page: "#EDEAE4", card: "#F8F6F1", text: "#1C211F", second: "#B08D4F" }),
  },
  crepuscule: {
    id: "crepuscule",
    number: 45,
    name: "Crépuscule",
    description: "Le soir sur la lagune : le soleil se couche, et chaque boisson est une fenêtre qui s'ouvre.",
    suits: "Bars, lounges, rooftops",
    family: "nuit",
    accent: BRAISE,
    palette: (accent) => ({ banner: mix(accent, "#3A1B45", 0.3), page: "#231A33", card: "#3B2D52", text: "#FBF0E2", second: "#F6B84B" }),
  },
  clef: {
    id: "clef",
    number: 61,
    name: "Clef",
    description: "La réception : on entre par le trou de la serrure, et chaque service est une clef à son crochet.",
    suits: "Hôtels, résidences",
    family: "sejour",
    accent: LAGUNE,
    palette: (accent) => ({ banner: "#5B3A22", page: mix(accent, "#F3EBDD", 0.16), card: "#FFFBF2", text: "#22201B", second: "#B98A3E" }),
  },
};

export const DEFAULT_TEMPLATE: TemplateId = "braise";
