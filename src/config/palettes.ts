import type { Gradient, GradientPart, ThemeColors } from "@/lib/theme/types";

/**
 * Les palettes toutes prêtes de l'écran Apparence : un clic change ensemble le
 * bandeau, le fond, les cartes, le texte et les couleurs. Ce sont des aplats ;
 * le dégradé est un choix du gérant, et seules les dernières en ont un. Un test
 * vérifie que chacune se lit sans aucun ajustement.
 */
export interface Palette {
  id: string;
  name: string;
  /** La couleur principale. */
  accent: string;
  colors: ThemeColors;
  gradients?: Partial<Record<GradientPart, Gradient>>;
}

export const PALETTES: readonly Palette[] = [
  { id: "foyer", name: "Foyer", accent: "#D8481B", colors: { banner: "#1F1512", page: "#FBEEDF", card: "#FFF9F0", text: "#2A1710", second: "#E0A526" } },
  { id: "charbon", name: "Charbon", accent: "#E8642C", colors: { banner: "#0F0C0B", page: "#1B1715", card: "#28211D", text: "#F4E9DC", second: "#E0B04A" } },
  { id: "lagune", name: "Lagune", accent: "#0B7F86", colors: { banner: "#08363B", page: "#E6F2EF", card: "#FFFFFF", text: "#0B2A2E", second: "#E39B4A" } },
  { id: "bissap", name: "Bissap", accent: "#A3154A", colors: { banner: "#4A0A22", page: "#FBEDEF", card: "#FFFFFF", text: "#33101D", second: "#D98E3F" } },
  { id: "piment", name: "Piment", accent: "#C8202F", colors: { banner: "#C8202F", page: "#FCEFE6", card: "#FFFFFF", text: "#2C0E0E", second: "#E9A41B" } },
  { id: "attieke", name: "Attiéké", accent: "#D9930A", colors: { banner: "#F0B429", page: "#FFF8E3", card: "#FFFFFF", text: "#2E2205", second: "#2F7A4A" } },
  { id: "foret", name: "Forêt", accent: "#2C6E3F", colors: { banner: "#12301D", page: "#EEF2E4", card: "#FBFCF6", text: "#14261A", second: "#D8A21B" } },
  { id: "cacao", name: "Cacao", accent: "#8A4B22", colors: { banner: "#24130B", page: "#F3E7D8", card: "#FDF7EE", text: "#2B1609", second: "#C98A3C" } },
  { id: "terre", name: "Terre", accent: "#B9532F", colors: { banner: "#B04A28", page: "#F4E4D4", card: "#FBF3E9", text: "#33190F", second: "#3F7A78" } },
  { id: "or-noir", name: "Or noir", accent: "#C9A13B", colors: { banner: "#0A0907", page: "#12100D", card: "#1E1A15", text: "#F1E6CF", second: "#8C7434" } },
  { id: "indigo", name: "Indigo", accent: "#34459B", colors: { banner: "#161E4A", page: "#EDEFF6", card: "#FFFFFF", text: "#131A3B", second: "#E2873F" } },
  { id: "mer", name: "Mer", accent: "#1F6FA8", colors: { banner: "#1B5E90", page: "#E9F1F5", card: "#FFFFFF", text: "#0F2636", second: "#E6B23A" } },
  { id: "menthe", name: "Menthe", accent: "#1B7A63", colors: { banner: "#0C3A2F", page: "#EAF5EF", card: "#FFFFFF", text: "#0D2A22", second: "#E2674B" } },
  { id: "craie", name: "Craie", accent: "#E8C766", colors: { banner: "#18201D", page: "#25302C", card: "#313E38", text: "#F3EEDF", second: "#D98467" } },
  { id: "journal", name: "Journal", accent: "#B3261E", colors: { banner: "#F5F1E6", page: "#F5F1E6", card: "#FFFFFF", text: "#1A1A1A", second: "#1F5FA8" } },
  { id: "encre", name: "Encre", accent: "#14213D", colors: { banner: "#14213D", page: "#FAF6EF", card: "#FFFFFF", text: "#14213D", second: "#F2622E" } },
  { id: "couchant", name: "Couchant", accent: "#C9512B", colors: { banner: "#5A1B2C", page: "#FBE6D4", card: "#FFF8F0", text: "#331413", second: "#E0A526" }, gradients: { banner: { colors: ["#3B1328", "#A8412B"], angle: 160 }, page: { colors: ["#FDF1E4", "#F8D9BF"], angle: 180 } } },
  { id: "lagon", name: "Lagon", accent: "#0B7F86", colors: { banner: "#0A4A50", page: "#E6F4F1", card: "#FFFFFF", text: "#08282C", second: "#E39B4A" }, gradients: { banner: { colors: ["#06333A", "#13787C"], angle: 160 }, page: { colors: ["#F3FAF8", "#D5ECE8"], angle: 180 } } },
  { id: "nuit", name: "Nuit", accent: "#E8A23C", colors: { banner: "#0B0F1E", page: "#121728", card: "#1D2439", text: "#F2EDE0", second: "#5FA8C4" }, gradients: { banner: { colors: ["#0B0F1E", "#24305A"], angle: 170 }, page: { colors: ["#0E1322", "#1C2440"], angle: 180 } } },
];
