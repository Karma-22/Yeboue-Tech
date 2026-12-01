import { FONT_WIDTHS, FONTS, fontStack } from "@/config/fonts";
import { TEMPLATES, type TemplateId } from "@/config/templates";
import { accentStyle, accentTheme, contrast, mix } from "@/lib/utils/color";
import type { Gradient, GradientPart, PageTheme, ThemeColors } from "./types";

/*
 * De l'apparence choisie aux variables CSS que lisent les modèles
 * (ARCHITECTURE.md §10.1). Tout se calcule ici, et le texte reste lisible quoi
 * que le gérant choisisse : on ajuste, on le lui dit, on ne refuse jamais.
 */

/** Le contraste minimum d'un texte sur son fond (WCAG AA). */
const READABLE = 4.5;
/** Le contraste visé quand on corrige un texte : franc, plutôt qu'un gris tout juste lisible. */
const CLEAR = 8;
const BLACK = "#000000";
const WHITE = "#FFFFFF";

/** Ce que le garde-fou a dû changer, pour le dire au gérant. */
export type ThemeNotice = "text-page" | "text-card" | "gradient-page" | "gradient-banner" | "gradient-button";

/** Les couleurs que traverse un dégradé : un texte posé dessus doit se lire partout. */
function samples(stops: string[]): string[] {
  if (stops.length === 1) return stops;
  return stops.slice(0, -1).flatMap((from, index) => {
    const to = stops[index + 1];
    return [from, ...[0.875, 0.75, 0.625, 0.5, 0.375, 0.25, 0.125].map((share) => mix(from, to, share)), to];
  });
}

const lowest = (ink: string, backgrounds: string[]) => Math.min(...backgrounds.map((background) => contrast(ink, background)));

/** Rapproche une encre d'un extrême, par petits pas, jusqu'à ce qu'elle se lise bien partout. `null` si elle n'y arrive pas. */
function pushInk(ink: string, extreme: string, backgrounds: string[]): string | null {
  let best: string | null = null;
  for (let share = 1; share >= -0.001; share -= 0.05) {
    const candidate = mix(ink, extreme, Math.max(0, share));
    const ratio = lowest(candidate, backgrounds);
    if (ratio >= CLEAR) return candidate;
    if (ratio >= READABLE) best = candidate;
  }
  return best;
}

interface Legible {
  /** Le fond, adouci s'il le fallait. */
  stops: string[];
  /** Le texte qui se lit dessus. */
  ink: string;
  changed: "ink" | "stops" | null;
}

/** Un fond et un texte qui vont ensemble. On touche d'abord au texte ; au fond seulement si aucun texte ne s'y lit. */
export function legible(stops: string[], wanted: string): Legible {
  const crossed = samples(stops);
  if (lowest(wanted, crossed) >= READABLE) return { stops, ink: wanted, changed: null };

  const extremes = [BLACK, WHITE].sort((a, b) => lowest(b, crossed) - lowest(a, crossed));
  for (const extreme of extremes) {
    const ink = pushInk(wanted, extreme, crossed);
    if (ink) return { stops, ink, changed: "ink" };
  }

  // Le dégradé va du très clair au très foncé : on l'éloigne de son texte jusqu'à ce que tout se lise.
  const [ink] = extremes;
  const away = ink === BLACK ? WHITE : BLACK;
  for (let share = 0.95; share >= -0.001; share -= 0.05) {
    const softened = stops.map((stop) => (contrast(stop, ink) >= READABLE ? stop : mix(stop, away, Math.max(0, share))));
    if (lowest(ink, samples(softened)) >= READABLE) return { stops: softened, ink, changed: "stops" };
  }
  return { stops: [away], ink, changed: "stops" };
}

/** Une couleur ramenée vers l'encre jusqu'à pouvoir servir de texte sur ce fond. */
function asText(color: string, ink: string, stops: string[]): string {
  const crossed = samples(stops);
  for (let share = 1; share >= -0.001; share -= 0.05) {
    const candidate = mix(color, ink, Math.max(0, share));
    if (lowest(candidate, crossed) >= READABLE) return candidate;
  }
  return ink;
}

/** Une encre adoucie, pour les textes secondaires : aussi pâle que possible tant qu'elle se lit. */
function softer(ink: string, stops: string[]): string {
  const crossed = samples(stops);
  const ground = average(stops);
  for (let share = 0.68; share < 1; share += 0.04) {
    const candidate = mix(ink, ground, share);
    if (lowest(candidate, crossed) >= READABLE) return candidate;
  }
  return ink;
}

/** La couleur moyenne d'un dégradé, là où il faut une couleur unie (barre collée en haut, ombre). */
function average(stops: string[]): string {
  return stops.reduce((blend, stop, index) => mix(blend, stop, index / (index + 1)));
}

const fill = (stops: string[], angle: number) => (stops.length > 1 ? `linear-gradient(${angle}deg, ${stops.join(", ")})` : stops[0]);
const veil = (ink: string, percent: number) => `color-mix(in srgb, ${ink} ${percent}%, transparent)`;

/** Les couleurs que prend une page : celles du gérant, ou celles que son modèle tire de la couleur principale. */
export function themeColors(template: TemplateId, accent: string, theme: PageTheme | null): ThemeColors | null {
  const palette = TEMPLATES[template].palette;
  if (!palette) return null;
  return theme?.colors ?? palette(accentTheme(accent).accent);
}

interface ComputedTheme {
  vars: Record<string, string>;
  notices: ThemeNotice[];
}

export function computeTheme(template: TemplateId, accent: string, theme: PageTheme | null): ComputedTheme {
  const base = accentTheme(accent);
  const vars = accentStyle(accent);
  const notices: ThemeNotice[] = [];
  const colors = themeColors(template, accent, theme);
  // Un modèle pas encore converti ne connaît que la couleur principale.
  if (!colors) return { vars, notices };

  // Les polices : la page entière en hérite, panier et fiche d'un article compris.
  if (theme?.fonts.title) {
    vars["--title-font"] = fontStack(theme.fonts.title);
    vars["--font-bricolage"] = fontStack(theme.fonts.title);
    vars["--font-display"] = fontStack(theme.fonts.title);
    // Les lettres d'un modèle sont réglées pour sa propre police : une autre a besoin d'air, surtout une écriture à la main.
    vars["--title-tracking"] = "0em";
    const handwritten = FONTS[theme.fonts.title].group === "manuscrite";
    const [lower, caps] = FONT_WIDTHS[theme.fonts.title];
    vars["--title-leading"] = handwritten ? "1.12" : "1";
    vars["--title-em"] = String(lower);
    vars["--title-em-caps"] = String(handwritten ? lower : caps);
    // Une écriture à la main ne se lit pas en capitales : les modèles qui en mettent y renoncent.
    if (handwritten) vars["--title-case"] = "none";
  }
  if (theme?.fonts.text) {
    vars["--text-font"] = fontStack(theme.fonts.text);
    vars["--font-hanken"] = fontStack(theme.fonts.text);
    vars["--font-sans"] = fontStack(theme.fonts.text);
  }

  const own = TEMPLATES[template].gradients?.(base.accent);
  const gradientOf = (part: GradientPart): Gradient | null => theme?.gradients[part] ?? own?.[part] ?? null;
  const part = (name: GradientPart, plain: string[], wanted: string) => {
    const gradient = gradientOf(name);
    const result = legible(gradient?.colors ?? plain, wanted);
    if (result.changed === "stops") notices.push(`gradient-${name}`);
    return { ...result, fill: fill(result.stops, gradient?.angle ?? 160) };
  };

  const page = part("page", [colors.page], colors.text);
  if (page.changed === "ink" && theme?.colors) notices.push("text-page");
  const card = legible([colors.card], colors.text);
  if (card.changed === "ink" && theme?.colors) notices.push("text-card");
  const banner = part("banner", [colors.banner], contrast(colors.text, colors.banner) >= READABLE ? colors.text : WHITE);
  // Le texte des boutons : une couleur de la page si elle se lit, pour que tout reste de la même famille.
  const buttonInk = [colors.text, colors.card, colors.page].find((ink) => contrast(ink, base.accent) >= READABLE) ?? base.onAccent;
  const button = part("button", [base.accent], buttonInk);
  const second = legible([colors.second], contrast(colors.text, colors.second) >= contrast(WHITE, colors.second) ? colors.text : WHITE);

  Object.assign(vars, {
    "--page": average(page.stops),
    "--page-fill": page.fill,
    "--page-ink": page.ink,
    "--page-muted": softer(page.ink, page.stops),
    "--page-line": veil(page.ink, 16),
    "--page-brand": asText(base.accent, page.ink, page.stops),
    "--card": colors.card,
    "--card-ink": card.ink,
    "--card-muted": softer(card.ink, [colors.card]),
    "--card-line": veil(card.ink, 14),
    "--card-brand": asText(base.accent, card.ink, [colors.card]),
    "--banner": average(banner.stops),
    "--banner-fill": banner.fill,
    "--banner-ink": banner.ink,
    "--banner-muted": softer(banner.ink, banner.stops),
    "--banner-line": veil(banner.ink, 22),
    "--banner-brand": asText(base.accent, banner.ink, banner.stops),
    "--button-fill": button.fill,
    "--button-ink": button.ink,
    "--second": colors.second,
    "--second-ink": second.ink,
    // Le panier et la fiche d'un article lisent les jetons du site : ils prennent les couleurs des cartes.
    "--surface-raised": colors.card,
    "--surface-sunken": mix(card.ink, colors.card, 0.07),
    "--fg": card.ink,
    "--fg-muted": softer(card.ink, [colors.card]),
    "--fg-subtle": softer(card.ink, [colors.card]),
    "--line": veil(card.ink, 16),
    "--line-strong": veil(card.ink, 48),
    "--focus": card.ink,
  });
  return { vars, notices };
}

/** Les variables CSS d'une page. */
export function themeStyle(template: TemplateId, accent: string, theme: PageTheme | null): Record<string, string> {
  return computeTheme(template, accent, theme).vars;
}
