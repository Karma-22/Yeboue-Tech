import { z } from "zod";
import { EXPIRY, PLANS, TRIAL, type Plan, type PlanId } from "@/config/plans";
import { site } from "@/config/site";
import { isTemplateId, TEMPLATE_IDS, type TemplateId } from "@/config/templates";

/*
 * Les réglages que le fondateur change depuis son administration, sans toucher
 * au code (ARCHITECTURE.md §7 bis). Ce fichier est pur : il dit leur forme et
 * leurs valeurs de départ. Ils sont lus par src/lib/settings/load.ts.
 */

export const SIGNUP_MODES = ["open", "invite", "closed"] as const;
export type SignupMode = (typeof SIGNUP_MODES)[number];

export const PAY_METHODS = ["wave", "orange", "mtn", "moov"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];
export const PAY_LABELS: Record<PayMethod, string> = { wave: "Wave", orange: "Orange Money", mtn: "MTN MoMo", moov: "Moov Money" };
export const METHOD_LABELS: Record<PayMethod | "cash", string> = { ...PAY_LABELS, cash: "Espèces" };

export const SOCIALS = ["facebook", "instagram", "tiktok"] as const;
export type Social = (typeof SOCIALS)[number];
export const SOCIAL_LABELS: Record<Social, string> = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok" };

export interface SiteSettings {
  /** Le jour de l'ouverture officielle. Avant lui, l'essai d'un inscrit ne commence pas encore. */
  openingAt: number | null;
  signups: SignupMode;
  /** Ce qui suit « /acces/ » dans le lien qui ouvre l'inscription quand elle est sur invitation. */
  inviteCode: string;
  /** Prévenir à chaque inscription, chaque restaurant, chaque paiement annoncé. */
  notify: boolean;
  /** Où écrire. Vide : à l'adresse du compte administrateur. */
  notifyEmail: string;
  prices: Record<PlanId, number>;
  seats: Record<PlanId, number>;
  trialDays: number;
  graceDays: number;
  limitedDays: number;
  /** La remise, en pour cent, sur 3, 6 et 12 mois payés d'un coup. */
  discounts: { m3: number; m6: number; m12: number };
  /** Le numéro WhatsApp du site. Vide : celui de src/config/site.ts. */
  whatsapp: string;
  /** Les numéros qui reçoivent l'argent. Vide : ce moyen de paiement n'est pas proposé. */
  payTo: Record<PayMethod, string>;
  social: Record<Social, string>;
  hiddenTemplates: TemplateId[];
  maintenance: boolean;
  maintenanceMessage: string;
  /** Le premier message écrit à un prospect. {nom} et {lien} y sont remplacés. */
  prospectMessage: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  openingAt: null,
  signups: "open",
  inviteCode: "",
  notify: true,
  notifyEmail: "",
  prices: { menu: PLANS.menu.monthlyPrice, menu_orders: PLANS.menu_orders.monthlyPrice },
  seats: { menu: PLANS.menu.maxMembers, menu_orders: PLANS.menu_orders.maxMembers },
  trialDays: TRIAL.days,
  graceDays: EXPIRY.graceDays,
  limitedDays: EXPIRY.limitedDays,
  discounts: { m3: 0, m6: 0, m12: 0 },
  whatsapp: "",
  payTo: { wave: site.contact.whatsapp, orange: site.contact.whatsapp, mtn: "", moov: "" },
  social: { facebook: "", instagram: "", tiktok: "" },
  hiddenTemplates: [],
  maintenance: false,
  maintenanceMessage: "Nous améliorons le site. Vos clients voient toujours votre carte et peuvent toujours commander.",
  prospectMessage:
    "Bonjour {nom}, je suis de Yéboué Tech, à Abidjan. Nous mettons la carte des restaurants dans le téléphone des clients, avec un QR Code sur chaque table. Voici un exemple : {lien}. Si cela vous intéresse, répondez OUI et je vous montre la vôtre, sans engagement.",
};

const whole = (max: number) => z.number().int().min(0).max(max);
const phone = z.string().regex(/^(225\d{10})?$/);
const link = z.string().max(200);
const D = DEFAULT_SETTINGS;

/** Ce qui vient de la base est relu champ par champ : une valeur abîmée laisse la place à celle de départ. */
const schema = z.object({
  openingAt: z.number().nullable().catch(D.openingAt),
  signups: z.enum(SIGNUP_MODES).catch(D.signups),
  inviteCode: z.string().max(40).catch(D.inviteCode),
  notify: z.boolean().catch(D.notify),
  notifyEmail: z.string().max(120).catch(D.notifyEmail),
  prices: z.object({ menu: whole(1_000_000), menu_orders: whole(1_000_000) }).catch(D.prices),
  seats: z.object({ menu: whole(200), menu_orders: whole(200) }).catch(D.seats),
  trialDays: whole(365).catch(D.trialDays),
  graceDays: whole(365).catch(D.graceDays),
  limitedDays: whole(365).catch(D.limitedDays),
  discounts: z.object({ m3: whole(90), m6: whole(90), m12: whole(90) }).catch(D.discounts),
  whatsapp: phone.catch(D.whatsapp),
  payTo: z.object({ wave: phone, orange: phone, mtn: phone, moov: phone }).catch(D.payTo),
  social: z.object({ facebook: link, instagram: link, tiktok: link }).catch(D.social),
  hiddenTemplates: z
    .array(z.string())
    .transform((ids) => ids.filter(isTemplateId))
    // Il en reste toujours au moins un à choisir.
    .transform((ids) => (ids.length < TEMPLATE_IDS.length ? ids : []))
    .catch(D.hiddenTemplates),
  maintenance: z.boolean().catch(D.maintenance),
  maintenanceMessage: z.string().max(300).catch(D.maintenanceMessage),
  prospectMessage: z.string().max(900).catch(D.prospectMessage),
});

export function readSettings(raw: unknown): SiteSettings {
  return schema.parse(raw && typeof raw === "object" ? raw : {});
}

/** Les offres, leurs prix et les délais : ce que les pages et les règles d'abonnement utilisent. */
export interface Catalog {
  plans: Record<PlanId, Plan>;
  trialDays: number;
  graceDays: number;
  limitedDays: number;
  discounts: SiteSettings["discounts"];
}

export function catalogOf(settings: SiteSettings): Catalog {
  const plan = (id: PlanId): Plan => ({ ...PLANS[id], monthlyPrice: settings.prices[id], maxMembers: settings.seats[id] });
  return {
    plans: { menu: plan("menu"), menu_orders: plan("menu_orders") },
    trialDays: settings.trialDays,
    graceDays: settings.graceDays,
    limitedDays: settings.limitedDays,
    discounts: settings.discounts,
  };
}

export const DEFAULT_CATALOG: Catalog = catalogOf(DEFAULT_SETTINGS);

/** Le numéro qu'on montre et qu'on appelle. */
export function contactOf(settings: Pick<SiteSettings, "whatsapp">): { whatsapp: string; phone: string; display: string } {
  const digits = settings.whatsapp || site.contact.whatsapp;
  const local = digits.startsWith("225") ? digits.slice(3) : digits;
  return { whatsapp: digits, phone: `+${digits}`, display: `+225 ${local.replace(/(\d{2})(?=\d)/g, "$1 ")}` };
}
