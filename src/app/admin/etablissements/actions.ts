"use server";

import { refresh, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PLANS } from "@/config/plans";
import { TEMPLATES } from "@/config/templates";
import { trace } from "@/lib/admin/log";
import { requireAdmin } from "@/lib/auth/admin";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { VIEW_AS_COOKIE } from "@/lib/auth/session";
import { extendPeriod, startTrial } from "@/lib/billing/subscription";
import { createInvitation, deleteInvitation } from "@/lib/db/admin";
import { pageTag } from "@/lib/db/core";
import {
  createEstablishment,
  getEstablishment,
  renameSlug,
  setSubscription,
  setTrashed,
  SlugTakenError,
  transferOwnership,
  updateEstablishment,
} from "@/lib/db/establishments";
import { seedMenu } from "@/lib/db/menu";
import { getAdminFile, saveAdminFile } from "@/lib/db/platform";
import { purgeEstablishment, PurgeRefusedError } from "@/lib/db/purge";
import { createZone } from "@/lib/db/tables";
import { ROLES, type Establishment, type Role, type Subscription } from "@/lib/db/types";
import { findUserByEmail, getUser } from "@/lib/db/users";
import { getSettings } from "@/lib/settings/load";
import { formatDate } from "@/lib/utils/format";
import { slugCandidates, slugProblem } from "@/lib/utils/slug";
import {
  adminEstablishmentSchema,
  fileSchema,
  giftSchema,
  ownerSchema,
  parseForm,
  slugSchema,
  subscriptionSchema,
  type FormState,
} from "@/lib/validation/forms";
import { sampleMenu } from "@/templates/sample";

/* Ce que l'administration fait sur un établissement (ARCHITECTURE.md §6.10). Chaque action laisse une ligne au journal. */

const DAY = 24 * 60 * 60 * 1000;
const GONE = "Cet établissement n'existe plus.";

interface Result {
  ok: boolean;
  message?: string;
}

/** Vide le cache de sa page publique, et rafraîchit l'écran. */
function publish(establishment: Pick<Establishment, "slug">) {
  updateTag(pageTag(establishment.slug));
  refresh();
}

const describe = (subscription: Subscription | null) =>
  subscription
    ? `${PLANS[subscription.plan].name}, jusqu'au ${formatDate(subscription.periodEndsAt ?? subscription.trialEndsAt)}${subscription.periodEndsAt === null ? " (essai)" : ""}`
    : "aucun";

/** Coupe un établissement, ou le rétablit. Ses données ne sont jamais effacées. */
export async function setSuspension(id: string, suspended: boolean): Promise<Result> {
  const admin = await requireAdmin("establishments.edit");
  const establishment = await getEstablishment(id);
  if (!establishment?.subscription) return { ok: false, message: "Cet établissement n'a pas encore d'abonnement." };
  await setSubscription(id, { ...establishment.subscription, suspended });
  await trace(admin, { action: suspended ? "Établissement suspendu" : "Établissement rétabli", targetId: id, details: establishment.name });
  publish(establishment);
  return { ok: true };
}

/** Offre des jours d'essai en plus : un geste commercial, tant que rien n'a été payé. */
export async function extendTrial(id: string, days: number): Promise<Result> {
  const admin = await requireAdmin("establishments.edit");
  const establishment = await getEstablishment(id);
  const subscription = establishment?.subscription;
  if (!establishment || !subscription) return { ok: false, message: "Cet établissement n'a pas encore d'abonnement." };
  if (subscription.periodEndsAt !== null) return { ok: false, message: "L'essai est terminé : cet établissement a déjà payé." };
  if (!Number.isInteger(days) || days < 1 || days > 30) return { ok: false, message: "Entre 1 et 30 jours." };
  const next = { ...subscription, trialEndsAt: Math.max(Date.now(), subscription.trialEndsAt) + days * DAY };
  await setSubscription(id, next);
  await trace(admin, { action: "Essai prolongé", targetId: id, details: `${establishment.name} : ${days} jours de plus`, before: describe(subscription), after: describe(next) });
  publish(establishment);
  return { ok: true };
}

/** Choisit l'offre et la date de fin à la main. */
export async function changeSubscription(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("establishments.edit");
  const parsed = parseForm(subscriptionSchema, formData);
  if ("state" in parsed) return parsed.state;
  const establishment = await getEstablishment(id);
  const current = establishment?.subscription;
  if (!establishment || !current) return { message: "La création guidée n'est pas terminée : aucun abonnement à changer." };
  // Une date choisie vaut jusqu'à la fin de ce jour-là.
  const end = parsed.data.endsAt === null ? null : parsed.data.endsAt + DAY - 1;
  const next: Subscription = {
    ...current,
    plan: parsed.data.plan,
    ...(end === null ? {} : current.periodEndsAt === null ? { trialEndsAt: end, early: false } : { periodEndsAt: end }),
  };
  await setSubscription(id, next);
  await trace(admin, { action: "Abonnement modifié", targetId: id, details: establishment.name, before: describe(current), after: describe(next) });
  publish(establishment);
  return { ok: true, message: `Enregistré : ${describe(next)}.` };
}

/** Offre des mois : pour un pilote, un partenaire, un dédommagement. Ne compte pas dans l'argent. */
export async function giveMonths(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("establishments.edit");
  const parsed = parseForm(giftSchema, formData);
  if ("state" in parsed) return parsed.state;
  const establishment = await getEstablishment(id);
  if (!establishment) return { message: GONE };
  const now = Date.now();
  const current = establishment.subscription ?? { plan: "menu_orders" as const, trialEndsAt: now, periodEndsAt: null, suspended: false };
  const next: Subscription = { ...extendPeriod(current, current.plan, parsed.data.months, now), offered: true };
  await setSubscription(id, next);
  await trace(admin, { action: "Mois offerts", targetId: id, details: `${establishment.name} : ${parsed.data.months} mois (${parsed.data.reason})`, before: describe(establishment.subscription), after: describe(next) });
  publish(establishment);
  return { ok: true, message: `Offert jusqu'au ${formatDate(next.periodEndsAt ?? now)}.` };
}

export async function setOnline(id: string, published: boolean): Promise<Result> {
  const admin = await requireAdmin("establishments.edit");
  const establishment = await getEstablishment(id);
  if (!establishment) return { ok: false, message: GONE };
  await updateEstablishment(id, { published });
  await trace(admin, { action: published ? "Page mise en ligne" : "Page retirée", targetId: id, details: establishment.name });
  publish(establishment);
  return { ok: true };
}

const SLUG_PROBLEMS = {
  "too-short": "Trois caractères au moins.",
  "too-long": "40 caractères au plus.",
  invalid: "Des lettres sans accent, des chiffres et des tirets seulement.",
  reserved: "Ce mot est réservé au site.",
} as const;

/** Change l'adresse de la page. L'ancienne y mène toujours : les QR Codes imprimés continuent de marcher. */
export async function changeSlug(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("establishments.edit");
  const parsed = parseForm(slugSchema, formData);
  if ("state" in parsed) return parsed.state;
  const { slug } = parsed.data;
  const problem = slugProblem(slug);
  if (problem) return { errors: { slug: SLUG_PROBLEMS[problem] }, values: { slug } };
  const establishment = await getEstablishment(id);
  if (!establishment) return { message: GONE };
  if (establishment.slug === slug) return { ok: true, message: "C'est déjà son adresse." };
  try {
    const { previous } = await renameSlug(id, slug);
    updateTag(pageTag(previous));
  } catch (error) {
    if (error instanceof SlugTakenError) return { errors: { slug: "Cette adresse est déjà prise." }, values: { slug } };
    throw error;
  }
  await trace(admin, { action: "Adresse changée", targetId: id, details: establishment.name, before: `/${establishment.slug}`, after: `/${slug}` });
  publish({ slug });
  return { ok: true, message: "L'adresse est changée. L'ancienne mène à la nouvelle." };
}

/** Donne l'établissement à un autre compte. */
export async function changeOwner(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("establishments.edit");
  const parsed = parseForm(ownerSchema, formData);
  if ("state" in parsed) return parsed.state;
  const [establishment, user] = await Promise.all([getEstablishment(id), findUserByEmail(parsed.data.email)]);
  if (!establishment) return { message: GONE };
  if (!user) return { errors: { email: "Aucun compte n'a cette adresse. La personne doit d'abord s'inscrire." }, values: { email: parsed.data.email } };
  const former = await getUser(establishment.ownerId);
  await transferOwnership(id, user, parsed.data.keep);
  await trace(admin, { action: "Propriétaire changé", targetId: id, details: establishment.name, before: former?.email ?? "inconnu", after: user.email });
  publish(establishment);
  return { ok: true, message: `${user.firstName} ${user.lastName} en est maintenant propriétaire.` };
}

/** Les notes et les étiquettes de l'administration : le gérant ne les voit jamais. */
export async function saveFile(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("establishments.view");
  const parsed = parseForm(fileSchema, formData);
  if ("state" in parsed) return parsed.state;
  const tags = [...new Set(parsed.data.tags.split(",").map((tag) => tag.trim().toLowerCase().slice(0, 20)).filter(Boolean))].slice(0, 8);
  await saveAdminFile(id, { note: parsed.data.note, tags });
  refresh();
  return { ok: true, message: "Enregistré." };
}

/* ——— Corbeille ——— */

export async function trash(id: string): Promise<Result> {
  const admin = await requireAdmin("establishments.delete");
  const establishment = await getEstablishment(id);
  if (!establishment) return { ok: false, message: GONE };
  await setTrashed(id, true);
  await trace(admin, { action: "Mis à la corbeille", targetId: id, details: establishment.name });
  publish(establishment);
  return { ok: true };
}

export async function restore(id: string): Promise<Result> {
  const admin = await requireAdmin("establishments.delete");
  const establishment = await getEstablishment(id);
  if (!establishment) return { ok: false, message: GONE };
  await setTrashed(id, false);
  await trace(admin, { action: "Sorti de la corbeille", targetId: id, details: establishment.name });
  publish(establishment);
  return { ok: true };
}

/** Efface pour de bon. La base refuse tout ce qui n'a pas passé 30 jours à la corbeille. */
export async function purge(id: string): Promise<Result> {
  const admin = await requireAdmin("establishments.delete");
  const establishment = await getEstablishment(id);
  if (!establishment) return { ok: false, message: GONE };
  try {
    await purgeEstablishment(id);
  } catch (error) {
    if (error instanceof PurgeRefusedError) return { ok: false, message: error.message };
    throw error;
  }
  updateTag(pageTag(establishment.slug));
  await trace(admin, { action: "Effacé pour de bon", targetId: id, details: establishment.name });
  redirect("/admin/etablissements?vue=corbeille");
}

/* ——— Entrer dans son tableau de bord ——— */

/** Ouvre le tableau de bord d'un gérant pour l'aider. Chaque ouverture est inscrite au journal. */
export async function openDashboard(id: string): Promise<void> {
  const admin = await requireAdmin("establishments.open");
  const establishment = await getEstablishment(id);
  if (!establishment) redirect("/admin/etablissements");
  (await cookies()).delete(VIEW_AS_COOKIE);
  await trace(admin, { action: "Tableau de bord ouvert", targetId: id, details: establishment.name });
  redirect(`/app/${id}`);
}

/** L'ouvre comme le verrait un membre de l'équipe : exactement ses menus, exactement ses droits. */
export async function enterAs(id: string, role: Role): Promise<void> {
  const admin = await requireAdmin("establishments.open");
  const establishment = await getEstablishment(id);
  if (!establishment || !ROLES.includes(role)) redirect("/admin/etablissements");
  (await cookies()).set(VIEW_AS_COOKIE, `${id}:${role}`, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 4 * 60 * 60 });
  if (!establishment.test) {
    await trace(admin, { action: "Tableau de bord ouvert", targetId: id, details: `${establishment.name}, vu comme ${ROLE_LABELS[role]}` });
  }
  redirect(role === "waiter" || role === "kitchen" ? `/app/${id}/commandes` : `/app/${id}`);
}

/* ——— Créer un établissement pour un client ——— */

const HANDOVER_MS = 30 * DAY;

/** Prépare un établissement complet pour un client. Il le reprendra par un lien, avec son propre mot de passe. */
export async function createForClient(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("establishments.create");
  const parsed = parseForm(adminEstablishmentSchema, formData);
  if ("state" in parsed) return parsed.state;
  const { name, type, district, whatsapp, template, plan, tables, ownerName, sample } = parsed.data;
  const owner = await getUser(admin.session.userId);
  if (!owner) return { message: "Votre fiche de compte est introuvable. Déconnectez-vous, puis reconnectez-vous." };

  let created: Establishment | null = null;
  for (const slug of slugCandidates(name, district)) {
    try {
      created = await createEstablishment({ name, slug, type, district, whatsapp, owner });
      break;
    } catch (error) {
      if (!(error instanceof SlugTakenError)) throw error;
    }
  }
  if (!created) return { errors: { name: "Ce nom ne peut pas servir d'adresse, ou il est déjà très utilisé. Ajoutez-lui un mot." } };

  await updateEstablishment(created.id, {
    template,
    accentColor: TEMPLATES[template].accent,
    published: true,
    setupStep: null,
    subscription: startTrial(plan, Date.now(), await getSettings()),
  });
  if (sample) await seedMenu(created.id, sampleMenu(type));
  if (tables > 0) await createZone(created.id, "Salle", tables, type === "hotel" ? "Chambre" : type === "residence" ? "Appartement" : "Table");
  const invitation = await createInvitation({ establishmentId: created.id, establishmentName: name, role: "owner", email: "", validMs: HANDOVER_MS });
  await saveAdminFile(created.id, { handover: { code: invitation.code, name: ownerName, phone: whatsapp, createdAt: Date.now() } });
  await trace(admin, { action: "Établissement préparé pour un client", targetId: created.id, details: `${name}, pour ${ownerName}` });
  updateTag(pageTag(created.slug));
  redirect(`/admin/etablissements/${created.id}`);
}

/** Refait le lien de reprise : l'ancien cesse de marcher. */
export async function renewHandover(id: string): Promise<Result> {
  const admin = await requireAdmin("establishments.create");
  const [establishment, file] = await Promise.all([getEstablishment(id), getAdminFile(id)]);
  if (!establishment || !file.handover) return { ok: false, message: "Cet établissement n'attend pas d'être repris." };
  await deleteInvitation(file.handover.code);
  const invitation = await createInvitation({ establishmentId: id, establishmentName: establishment.name, role: "owner", email: "", validMs: HANDOVER_MS });
  await saveAdminFile(id, { handover: { ...file.handover, code: invitation.code, createdAt: Date.now() } });
  await trace(admin, { action: "Lien de reprise refait", targetId: id, details: establishment.name });
  refresh();
  return { ok: true };
}

/** Annule la reprise : l'établissement reste à l'administration. */
export async function cancelHandover(id: string): Promise<Result> {
  const admin = await requireAdmin("establishments.create");
  const [establishment, file] = await Promise.all([getEstablishment(id), getAdminFile(id)]);
  if (!establishment || !file.handover) return { ok: false, message: "Cet établissement n'attend pas d'être repris." };
  await deleteInvitation(file.handover.code);
  await saveAdminFile(id, { handover: null });
  await trace(admin, { action: "Reprise annulée", targetId: id, details: establishment.name });
  refresh();
  return { ok: true };
}
