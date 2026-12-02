import { z } from "zod";
import { ACCENT_PRESETS, TEMPLATE_IDS } from "@/config/templates";
import { PLAN_IDS } from "@/config/plans";
import { ESTABLISHMENT_TYPES, PROSPECT_STATUSES, ROLES } from "@/lib/db/types";
import { themeField } from "@/lib/theme/schema";
import { isHexColor } from "@/lib/utils/color";
import { normalizePhone } from "@/lib/utils/phone";

/* Les règles de saisie de tous les formulaires. Les messages sont ceux que lit le gérant. */

/** Ce qu'une action de formulaire renvoie à la page. */
export interface FormState {
  /** Une erreur par champ, sous son nom. */
  errors?: Record<string, string>;
  /** Un message général, d'erreur ou de succès. */
  message?: string;
  ok?: boolean;
  /** Ce qui avait été saisi, pour ne pas le faire retaper. */
  values?: Record<string, string>;
}

/** Lit un formulaire avec un schéma : rend les données propres, ou les erreurs champ par champ. */
export function parseForm<T extends z.ZodType>(
  schema: T,
  formData: FormData,
): { data: z.infer<T> } | { state: FormState } {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") values[key] = value;
  }
  const result = schema.safeParse(values);
  if (result.success) return { data: result.data };

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? "form");
    errors[field] ??= issue.message;
  }
  // On ne renvoie jamais un mot de passe vers la page.
  const { password: _password, ...safe } = values;
  void _password;
  return { state: { errors, values: safe } };
}

const text = (label: string, max = 80) =>
  z
    .string()
    .trim()
    .min(1, `${label} est nécessaire.`)
    .max(max, `${label} est trop long (${max} caractères au plus).`);

const optionalText = (max: number) => z.string().trim().max(max, `Trop long (${max} caractères au plus).`).default("");

const phone = z
  .string()
  .transform((value, context) => {
    const normalized = normalizePhone(value);
    if (!normalized) {
      context.addIssue({ code: "custom", message: "Ce numéro n'a pas dix chiffres. Exemple : 07 00 00 00 00." });
      return z.NEVER;
    }
    return normalized;
  });

const email = z.string().trim().toLowerCase().pipe(z.email("Cette adresse e-mail n'est pas valide."));

const password = z
  .string()
  .min(8, "Le mot de passe doit faire au moins 8 caractères.")
  .max(100, "Le mot de passe est trop long.");

export const signUpSchema = z.object({
  firstName: text("Votre prénom", 40),
  lastName: text("Votre nom", 40),
  phone,
  email,
  password,
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Votre mot de passe est nécessaire."),
});

export const codeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Le code a six chiffres."),
});

export const resetRequestSchema = z.object({ email });

export const resetSchema = z.object({
  email,
  code: z.string().regex(/^\d{6}$/, "Le code a six chiffres."),
  password,
});

export const profileSchema = z.object({
  firstName: text("Votre prénom", 40),
  lastName: text("Votre nom", 40),
  phone,
});

export const newEstablishmentSchema = z.object({
  name: text("Le nom de l'établissement", 60),
  type: z.enum(ESTABLISHMENT_TYPES, "Choisissez un type d'établissement."),
  district: text("Le quartier", 40),
  whatsapp: phone,
});

export const appearanceSchema = z.object({
  template: z.enum(TEMPLATE_IDS, "Choisissez un modèle."),
  accentColor: z
    .string()
    .trim()
    .refine(isHexColor, "Cette couleur n'est pas valide. Exemple : #F2622E.")
    .default(ACCENT_PRESETS[0].value),
  theme: themeField,
});

export const informationSchema = z.object({
  name: text("Le nom de l'établissement", 60),
  description: optionalText(300),
  address: optionalText(120),
  district: text("Le quartier", 40),
  city: text("La ville", 40),
  hours: optionalText(120),
  phone,
  whatsapp: phone,
  googleReviewUrl: z
    .string()
    .trim()
    .refine((value) => value === "" || /^https:\/\/\S+$/.test(value), "Collez un lien qui commence par https://")
    .default(""),
  english: z.string().optional().transform((value) => value === "on"),
});

export const categorySchema = z.object({
  name: text("Le nom de la catégorie", 40),
  nameEn: optionalText(40),
});

/** Un prix en FCFA : vide (pas de prix), ou un nombre entier positif. Les espaces sont tolérées. */
const price = z
  .string()
  .transform((value) => value.replace(/[\s  ]/g, ""))
  .refine((value) => value === "" || /^\d{1,8}$/.test(value), "Le prix est un nombre entier, en francs CFA.")
  .transform((value) => (value === "" ? null : Number(value)));

export const itemSchema = z.object({
  categoryId: z.string().min(1, "Choisissez une catégorie."),
  name: text("Le nom", 60),
  nameEn: optionalText(60),
  description: optionalText(240),
  descriptionEn: optionalText(240),
  price,
  note: optionalText(20),
});

export const zoneSchema = z.object({
  name: text("Le nom de la zone", 30),
  count: z.coerce
    .number("Indiquez un nombre.")
    .int("Indiquez un nombre entier.")
    .min(1, "Il faut au moins une table.")
    .max(200, "200 au plus par zone."),
});

export const planSchema = z.object({
  plan: z.enum(PLAN_IDS, "Choisissez une offre."),
  whatsapp: phone,
});

export const invitationSchema = z.object({
  email,
  role: z.enum(ROLES.filter((role) => role !== "owner") as ["manager", "waiter", "kitchen"], "Choisissez un rôle."),
});

export const paymentSchema = z.object({
  establishmentId: z.string().min(1),
  plan: z.enum(PLAN_IDS, "Choisissez une offre."),
  months: z.coerce.number().int().min(1, "Au moins un mois.").max(24, "24 mois au plus."),
  amount: z.coerce.number("Indiquez le montant reçu.").int().min(0),
  method: z.enum(["wave", "orange", "mtn", "moov", "cash"], "Choisissez le moyen de paiement."),
  reference: optionalText(60),
});

/** « J'ai payé » : ce que le gérant annonce. Le montant, lui, est calculé par le serveur. */
export const claimSchema = z.object({
  plan: z.enum(PLAN_IDS, "Choisissez une offre."),
  months: z.coerce.number().pipe(z.union([z.literal(1), z.literal(3), z.literal(6), z.literal(12)], "Choisissez une durée.")),
  method: z.enum(["wave", "orange", "mtn", "moov", "cash"], "Choisissez le moyen de paiement."),
  reference: text("La référence du paiement", 60),
  promo: optionalText(24),
});

export const helpSchema = z.object({
  subject: text("Le sujet", 80),
  text: text("Votre message", 1500),
});

/* ——— Administration ——— */

const integer = (label: string, min: number, max: number) =>
  z.coerce.number(`${label} est un nombre.`).int(`${label} est un nombre entier.`).min(min, `${label} : ${min} au moins.`).max(max, `${label} : ${max} au plus.`);
const optionalPhone = z.string().transform((value, context) => {
  if (value.trim() === "") return "";
  const normalized = normalizePhone(value);
  if (normalized) return normalized;
  context.addIssue({ code: "custom", message: "Ce numéro n'a pas dix chiffres. Exemple : 07 00 00 00 00." });
  return z.NEVER;
});
/** Une date de calendrier (`aaaa-mm-jj`), ou rien. Abidjan est à l'heure universelle : minuit là-bas est minuit ici. */
const optionalDay = z
  .string()
  .trim()
  .refine((value) => value === "" || !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Cette date n'est pas valable.")
  .transform((value) => (value === "" ? null : Date.parse(`${value}T00:00:00Z`)));
const optionalLink = z
  .string()
  .trim()
  .max(200)
  .refine((value) => value === "" || /^https:\/\/\S+$/.test(value), "Collez un lien qui commence par https://");
const checked = z.string().optional().transform((value) => value === "on");

export const adminEstablishmentSchema = newEstablishmentSchema.extend({
  template: z.enum(TEMPLATE_IDS, "Choisissez un modèle."),
  plan: z.enum(PLAN_IDS, "Choisissez une offre."),
  tables: integer("Le nombre de tables", 0, 100),
  ownerName: text("Le nom du client", 60),
  sample: checked,
});

export const testSchema = z.object({
  name: text("Le nom", 60),
  type: z.enum(ESTABLISHMENT_TYPES, "Choisissez un type d'établissement."),
  template: z.enum(TEMPLATE_IDS, "Choisissez un modèle."),
  plan: z.enum(PLAN_IDS, "Choisissez une offre."),
  room: integer("Le nombre de tables en salle", 0, 60),
  terrace: integer("Le nombre de tables en terrasse", 0, 60),
});

export const subscriptionSchema = z.object({
  plan: z.enum(PLAN_IDS, "Choisissez une offre."),
  endsAt: optionalDay,
});

export const giftSchema = z.object({ months: integer("La durée", 1, 24), reason: text("La raison", 120) });
export const slugSchema = z.object({ slug: z.string().trim().toLowerCase().max(40, "40 caractères au plus.") });
export const ownerSchema = z.object({ email, keep: checked });
export const fileSchema = z.object({ note: optionalText(2000), tags: optionalText(200) });
export const reasonSchema = z.object({ reason: text("La raison", 160) });

export const adminPaymentSchema = paymentSchema.extend({ promo: optionalText(24) });

export const promoSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{3,24}$/, "De 3 à 24 lettres sans accent ou chiffres, sans espace."),
  percent: integer("La remise", 1, 100),
  maxUses: integer("Le nombre d'utilisations", 1, 100_000),
  endsAt: optionalDay,
  note: optionalText(80),
});

export const prospectSchema = z.object({
  name: text("Le nom du restaurant", 80),
  contact: optionalText(60),
  district: optionalText(40),
  phone: optionalPhone,
  note: optionalText(500),
});
export const prospectFollowUpSchema = z.object({
  status: z.enum(PROSPECT_STATUSES, "Choisissez un état."),
  nextAt: optionalDay,
  note: optionalText(500),
});
export const prospectImportSchema = z.object({ lines: text("La liste", 40_000) });

export const answerSchema = z.object({ answer: text("Votre réponse", 2000) });
export const announcementSchema = z.object({
  text: text("Le texte", 300),
  tone: z.enum(["info", "warning"]),
  audience: z.enum(["all", "trial", "paying", "menu", "menu_orders"]),
  endsAt: optionalDay,
});

export const openingSchema = z.object({ openingAt: optionalDay, signups: z.enum(["open", "invite", "closed"]) });
export const noticeSchema = z.object({
  notify: checked,
  notifyEmail: z.union([z.literal(""), email]),
});
export const pricesSchema = z.object({
  menu: integer("Le prix", 0, 1_000_000),
  menu_orders: integer("Le prix", 0, 1_000_000),
  menuSeats: integer("Le nombre d'accès", 1, 200),
  ordersSeats: integer("Le nombre d'accès", 1, 200),
  trialDays: integer("La durée", 1, 365),
  graceDays: integer("La durée", 0, 365),
  limitedDays: integer("La durée", 0, 365),
  m3: integer("La remise", 0, 90),
  m6: integer("La remise", 0, 90),
  m12: integer("La remise", 0, 90),
});
export const contactSchema = z.object({
  whatsapp: optionalPhone,
  wave: optionalPhone,
  orange: optionalPhone,
  mtn: optionalPhone,
  moov: optionalPhone,
  facebook: optionalLink,
  instagram: optionalLink,
  tiktok: optionalLink,
});
export const maintenanceSchema = z.object({ maintenance: checked, maintenanceMessage: text("Le message", 300) });
export const prospectMessageSchema = z.object({ prospectMessage: text("Le message", 900) });
export const teamSchema = z.object({ email, role: z.enum(["support", "sales", "accounting"], "Choisissez un rôle.") });

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: optionalText(500),
});
