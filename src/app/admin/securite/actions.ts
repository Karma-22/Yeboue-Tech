"use server";

import { refresh } from "next/cache";
import { site } from "@/config/site";
import { trace } from "@/lib/admin/log";
import { requireAdmin } from "@/lib/auth/admin";
import { ADMIN_ROLE_LABELS, roleOfClaims } from "@/lib/auth/admin-roles";
import { getDevice, listTeam, removeAdminDevice, removeAdminDevicesOf, removeTeamMember, saveTeamMember } from "@/lib/db/team";
import { findUserByEmail } from "@/lib/db/users";
import { trySendEmail } from "@/lib/email/send";
import { adminAuth } from "@/lib/firebase/admin";
import { parseForm, teamSchema, type FormState } from "@/lib/validation/forms";

/* Les appareils qui ouvrent l'administration, et les collaborateurs (ARCHITECTURE.md §3.2). */

interface Result {
  ok: boolean;
  message?: string;
}

/** Cet appareil devra de nouveau prouver qui il est, par un code reçu par e-mail. */
export async function closeDevice(id: string): Promise<Result> {
  const admin = await requireAdmin("security");
  const device = await getDevice(id);
  if (!device) return { ok: false, message: "Cet appareil est déjà fermé." };
  await removeAdminDevice(id);
  await trace(admin, { action: "Appareil fermé", targetId: device.userId, details: device.label });
  refresh();
  return { ok: true };
}

/**
 * Donne une partie de l'administration à un compte existant. Jamais tout : la
 * marque du fondateur ne se donne que depuis son ordinateur (npm run admin).
 */
export async function addTeamMember(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("security");
  const parsed = parseForm(teamSchema, formData);
  if ("state" in parsed) return parsed.state;
  const { email, role } = parsed.data;
  const user = await findUserByEmail(email);
  const record = user && (await adminAuth().getUser(user.id).catch(() => null));
  if (!user || !record) return { errors: { email: "Aucun compte n'a cette adresse. La personne doit d'abord s'inscrire sur le site." }, values: { email } };
  if (!record.emailVerified || record.disabled) return { errors: { email: "Ce compte n'a pas confirmé son adresse, ou il est bloqué." }, values: { email } };
  if (roleOfClaims(record.customClaims) === "founder") return { errors: { email: "Ce compte a déjà toute l'administration." } };
  await adminAuth().setCustomUserClaims(user.id, { ...record.customClaims, adminRole: role });
  const name = `${user.firstName} ${user.lastName}`.trim();
  await saveTeamMember({ userId: user.id, email, name, role, addedAt: Date.now() });
  await trace(admin, { action: "Collaborateur ajouté", targetId: user.id, details: `${name || email} : ${ADMIN_ROLE_LABELS[role]}` });
  await trySendEmail({
    to: email,
    subject: `Vous rejoignez l'équipe de ${site.name}`,
    title: "Bienvenue dans l'équipe.",
    intro: `Vous avez maintenant accès à l'administration de ${site.name}. Votre rôle : ${ADMIN_ROLE_LABELS[role]}.`,
    action: { label: "Ouvrir l'administration", url: `${site.url}/admin` },
    outro: "Déconnectez-vous, puis reconnectez-vous, pour que cela prenne effet. Un code vous sera demandé sur chaque nouvel appareil.",
  });
  refresh();
  return { ok: true, message: `${name || email} peut ouvrir sa partie, après s'être déconnecté puis reconnecté.` };
}

/** Retire un collaborateur : il perd l'accès tout de suite, sur tous ses appareils. */
export async function dismissTeamMember(userId: string): Promise<Result> {
  const admin = await requireAdmin("security");
  const member = (await listTeam()).find((entry) => entry.userId === userId);
  if (!member) return { ok: false, message: "Cette personne n'est pas dans l'équipe." };
  const record = await adminAuth().getUser(userId).catch(() => null);
  if (record) {
    const claims: Record<string, unknown> = { ...record.customClaims };
    delete claims.adminRole;
    await adminAuth().setCustomUserClaims(userId, claims);
  }
  await removeTeamMember(userId);
  await removeAdminDevicesOf(userId);
  await trace(admin, { action: "Collaborateur retiré", targetId: userId, details: member.name || member.email });
  refresh();
  return { ok: true };
}
