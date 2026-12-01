import { z } from "zod";
import { FONT_IDS, FONTS } from "@/config/fonts";
import { isHexColor } from "@/lib/utils/color";
import { EMPTY_THEME, isEmptyTheme, type PageTheme } from "./types";

/* La relecture de l'apparence : ce qui vient du navigateur ou d'une adresse n'est jamais cru sur parole. */

const hex = z
  .string()
  .trim()
  .refine(isHexColor, "Cette couleur n'est pas valide. Exemple : #F2622E.")
  .transform((value) => value.toUpperCase());

const gradient = z.object({
  colors: z.array(hex).min(2).max(3),
  angle: z.number().int().min(0).max(360),
});

const font = z.enum(FONT_IDS);

export const themeSchema: z.ZodType<PageTheme> = z.object({
  colors: z.object({ banner: hex, page: hex, card: hex, text: hex, second: hex }).nullable(),
  gradients: z.object({
    page: gradient.nullable(),
    banner: gradient.nullable(),
    button: gradient.nullable(),
  }),
  fonts: z.object({
    title: font.nullable(),
    // Une police d'affiche est illisible en petit : elle est refusée pour les textes.
    text: font.refine((id) => FONTS[id].text, "Cette police ne convient pas aux textes.").nullable(),
  }),
});

/** Relit une apparence enregistrée ou envoyée. Rend `null` si elle est vide, absente ou abîmée. */
export function parseTheme(value: unknown): PageTheme | null {
  const parsed = themeSchema.safeParse(value);
  return parsed.success && !isEmptyTheme(parsed.data) ? parsed.data : null;
}

/** L'inverse de `encodeTheme`. */
export function decodeTheme(value: string | undefined): PageTheme | null {
  if (!value || value.length > 2_000 || !/^[\w-]+$/.test(value)) return null;
  try {
    return parseTheme(JSON.parse(atob(value.replace(/-/g, "+").replace(/_/g, "/"))));
  } catch {
    return null;
  }
}

/** Le champ caché de l'écran Apparence. Un texte abîmé est une erreur, pas une apparence vide. */
export const themeField = z
  .string()
  .max(2_000)
  .optional()
  .transform((value, context): PageTheme => {
    if (!value) return EMPTY_THEME;
    try {
      const parsed = themeSchema.safeParse(JSON.parse(value));
      if (parsed.success) return parsed.data;
    } catch {
      // Même réponse que pour une apparence mal formée.
    }
    context.addIssue({ code: "custom", message: "Ces couleurs ou ces polices ne sont pas valides." });
    return z.NEVER;
  });
