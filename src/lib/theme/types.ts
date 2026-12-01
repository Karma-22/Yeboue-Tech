import type { FontId } from "@/config/fonts";

/*
 * L'apparence choisie par le gérant (ARCHITECTURE.md §10.1). La couleur
 * principale n'est pas ici : c'est `accentColor`, qui sert aussi au QR Code.
 * Partout, `null` veut dire « comme le modèle ».
 */

/** Les cinq couleurs qui accompagnent la couleur principale, en `#RRGGBB`. */
export interface ThemeColors {
  /** Le bandeau : le haut et le bas de la page. */
  banner: string;
  /** Le fond de la page. */
  page: string;
  /** Le fond des cartes, des listes et des fenêtres. */
  card: string;
  /** Le texte. */
  text: string;
  /** La seconde couleur, pour les détails. */
  second: string;
}

export interface Gradient {
  /** Deux ou trois couleurs. */
  colors: string[];
  /** La direction, en degrés : 0 vers le haut, 90 vers la droite, 180 vers le bas. */
  angle: number;
}

/** Ce qui peut porter un dégradé. */
export const GRADIENT_PARTS = ["page", "banner", "button"] as const;
export type GradientPart = (typeof GRADIENT_PARTS)[number];

export interface PageTheme {
  colors: ThemeColors | null;
  gradients: Record<GradientPart, Gradient | null>;
  fonts: { title: FontId | null; text: FontId | null };
}

/** Rien de réglé : la page a les couleurs et les polices de son modèle. */
export const EMPTY_THEME: PageTheme = {
  colors: null,
  gradients: { page: null, banner: null, button: null },
  fonts: { title: null, text: null },
};

export function isEmptyTheme(theme: PageTheme): boolean {
  return (
    theme.colors === null &&
    GRADIENT_PARTS.every((part) => theme.gradients[part] === null) &&
    theme.fonts.title === null &&
    theme.fonts.text === null
  );
}

/** L'apparence dans une adresse (`/apercu/braise?theme=…`) : du texte court, sans caractère spécial. */
export function encodeTheme(theme: PageTheme): string {
  return btoa(JSON.stringify(theme)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
