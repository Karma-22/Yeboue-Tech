"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { trace } from "@/lib/admin/log";
import { requireAdmin } from "@/lib/auth/admin";
import { roleOfClaims } from "@/lib/auth/admin-roles";
import { issueCode } from "@/lib/auth/codes";
import { sessionsCutoff } from "@/lib/auth/cutoff";
import { listMembershipsOf, removeMember } from "@/lib/db/establishments";
import { purgeUser, PurgeRefusedError } from "@/lib/db/purge";
import { getUser, updateUser } from "@/lib/db/users";
import { sendCodeEmail } from "@/lib/email/send";
import { adminAuth } from "@/lib/firebase/admin";

/* Dépanner, bloquer, effacer un compte. Jamais voir son mot de passe, ni se connecter à sa place. */

interface Result {
  ok: boolean;
  message?: string;
}

const record = (userId: string) => adminAuth().getUser(userId).catch(() => null);

/** Un compte d'administration ne se touche pas d'ici : seulement depuis la page Sécurité, ou le terminal du fondateur. */
async function ordinary(userId: string): Promise<{ user: NonNullable<Awaited<ReturnType<typeof record>>> } | { problem: string }> {
  const user = await record(userId);
  if (!user) return { problem: "Ce compte n'existe plus." };
  return roleOfClaims(user.customClaims) ? { problem: "C'est un compte d'administration : passez par la page Sécurité." } : { user };
}

/** Renvoie le code qui confirme son adresse, ou celui qui change son mot de passe. Le code part chez lui, jamais ici. */
export async function sendCode(userId: string, purpose: "verify" | "reset"): Promise<Result> {
  const admin = await requireAdmin("accounts.help");
  const user = await record(userId);
  if (!user?.email) return { ok: false, message: "Ce compte n'a pas d'adresse e-mail." };
  if (purpose === "verify" && user.emailVerified) return { ok: false, message: "Son adresse est déjà confirmée." };
  const issued = await issueCode(userId, purpose === "verify" ? "verify" : "reset");
  if (!issued.ok) return { ok: false, message: issued.reason === "too-soon" ? "Un code vient de partir : attendez une minute." : "Trop de codes demandés : attendez une heure." };
  const sent = await sendCodeEmail(user.email, issued.code, purpose === "verify" ? "verify" : "reset");
  if (!sent) return { ok: false, message: "L'e-mail n'a pas pu partir. Regardez « Santé du site »." };
  await trace(admin, { action: purpose === "verify" ? "Code de confirmation renvoyé" : "Code de mot de passe envoyé", targetId: userId, details: user.email });
  return {
    ok: true,
    message: purpose === "verify" ? "Le code est parti. Il le saisit sur la page où il s'était arrêté." : "Le code est parti. Il le saisit sur la page « Mot de passe oublié ».",
  };
}

/** Ferme toutes ses connexions : téléphone perdu, employé parti. Il peut se reconnecter avec son mot de passe. */
export async function closeSessions(userId: string): Promise<Result> {
  const admin = await requireAdmin("accounts.edit");
  const target = await ordinary(userId);
  if ("problem" in target) return { ok: false, message: target.problem };
  await adminAuth().revokeRefreshTokens(userId);
  await updateUser(userId, { sessionsFrom: sessionsCutoff(Date.now()) });
  await trace(admin, { action: "Connexions fermées", targetId: userId, details: target.user.email ?? userId });
  refresh();
  return { ok: true, message: "Ses connexions sont fermées." };
}

export async function setBlocked(userId: string, blocked: boolean): Promise<Result> {
  const admin = await requireAdmin("accounts.edit");
  const target = await ordinary(userId);
  if ("problem" in target) return { ok: false, message: target.problem };
  await adminAuth().updateUser(userId, { disabled: blocked });
  if (blocked) await adminAuth().revokeRefreshTokens(userId);
  // Bloqué puis débloqué, il devra se reconnecter : ses connexions d'avant ne reviennent pas.
  await updateUser(userId, { blocked, sessionsFrom: sessionsCutoff(Date.now()) });
  await trace(admin, { action: blocked ? "Compte bloqué" : "Compte débloqué", targetId: userId, details: target.user.email ?? userId });
  refresh();
  return { ok: true };
}

/** Efface un compte et ses données, à sa demande. Refusé tant qu'il possède un établissement. */
export async function deleteAccount(userId: string): Promise<Result> {
  const admin = await requireAdmin("accounts.edit");
  const target = await ordinary(userId);
  if ("problem" in target) return { ok: false, message: target.problem };
  const user = await getUser(userId);
  // Simple membre d'une équipe : il la quitte. Propriétaire : il faut d'abord donner son établissement.
  for (const { establishment, member } of user ? await listMembershipsOf(user) : []) {
    if (member?.role === "owner") return { ok: false, message: `Il possède « ${establishment.name} » : donnez-le à quelqu'un, ou mettez-le à la corbeille et effacez-le d'abord.` };
    await removeMember(establishment.id, userId);
  }
  try {
    await purgeUser(userId);
  } catch (error) {
    if (error instanceof PurgeRefusedError) return { ok: false, message: error.message };
    throw error;
  }
  await adminAuth().deleteUser(userId);
  // Son adresse ne reste pas au journal : il a demandé qu'on l'oublie.
  await trace(admin, { action: "Compte effacé à sa demande", targetId: userId, details: "" });
  redirect("/admin/comptes");
}
