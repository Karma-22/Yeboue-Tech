import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getEstablishment, getMember } from "@/lib/db/establishments";
import { ROLES, type Establishment, type Member, type Role, type UserProfile } from "@/lib/db/types";
import { createUser, getUser } from "@/lib/db/users";
import { adminAuth } from "@/lib/firebase/admin";
import { adminCan } from "./admin-roles";
import { isClosedSession } from "./cutoff";
import { getAdmin } from "./admin";
import { splitName } from "./names";
import { can, type Action } from "./permissions";
import { getSession, type Session } from "./session-core";

export { endSession, getSession, startSession, type Session } from "./session-core";

/* Qui est là, et ce que cette personne peut faire dans un établissement (ARCHITECTURE.md §3.3 et §12). */

export const getCurrentUser = cache(async (): Promise<UserProfile | null> => {
  const session = await getSession();
  if (!session) return null;
  return (await getUser(session.userId)) ?? restoreProfile(session);
});

/**
 * Le compte existe, mais pas sa fiche : l'inscription a été coupée entre les
 * deux. On la reconstruit à partir du compte, plutôt que de bloquer la personne.
 */
async function restoreProfile(session: Session): Promise<UserProfile | null> {
  try {
    const record = await adminAuth().getUser(session.userId);
    const profile: UserProfile = {
      id: record.uid,
      ...splitName(record.displayName),
      email: record.email ?? session.email,
      phone: "",
      establishmentIds: [],
      createdAt: Date.now(),
    };
    await createUser(profile);
    return profile;
  } catch {
    return null;
  }
}

/** Exige une personne connectée dont l'e-mail est vérifié ; sinon renvoie vers la bonne page. */
export async function requireUser(): Promise<{ session: Session; user: UserProfile }> {
  const session = await getSession();
  if (!session) redirect("/connexion");
  if (!session.emailVerified) redirect("/verification");
  const user = await getCurrentUser();
  // Un compte supprimé garde un cookie valable : on le ferme, sinon la connexion renverrait ici sans fin.
  if (!user) redirect("/deconnexion");
  // Compte bloqué, ou connexions fermées par l'administration : le cookie ne vaut plus rien.
  if (user.blocked || isClosedSession(user.sessionsFrom, session.authTime)) redirect("/deconnexion");
  return { session, user };
}

/** Le rôle que l'administration a choisi d'essayer dans un établissement : « identifiant:rôle ». */
export const VIEW_AS_COOKIE = "voir-comme";

/** Le rôle essayé dans cet établissement, si c'est bien l'administration qui regarde. */
export const viewedRole = cache(async (establishmentId: string): Promise<Role | null> => {
  const [id, role] = ((await cookies()).get(VIEW_AS_COOKIE)?.value ?? "").split(":");
  if (id !== establishmentId || !ROLES.includes(role as Role)) return null;
  return (await getAdmin()) ? (role as Role) : null;
});

export interface Access {
  session: Session;
  user: UserProfile;
  establishment: Establishment;
  member: Member;
}

/** Les droits de la personne connectée dans un établissement, ou `null` si elle n'en est pas membre. */
export const getAccess = cache(async (establishmentId: string): Promise<Access | null> => {
  const { session, user } = await requireUser();
  const [establishment, own] = await Promise.all([
    getEstablishment(establishmentId),
    getMember(establishmentId, session.userId),
  ]);
  if (!establishment) return null;
  // L'administration ouvre le tableau de bord d'un gérant pour l'aider, avec tous les droits (ARCHITECTURE.md §6.10).
  let member = own;
  if (!member || establishment.deletedAt) {
    const admin = await getAdmin();
    if (!admin || !adminCan(admin.role, "establishments.open")) return null;
    member = { userId: session.userId, role: "owner", name: "Administration", email: session.email, addedAt: 0 };
  }
  const role = await viewedRole(establishmentId);
  return { session, user, establishment, member: role ? { ...member, role } : member };
});

/** Pour une page : exige d'être membre et d'avoir le droit demandé, sinon retour à la liste. */
export async function requireAccess(establishmentId: string, action?: Action): Promise<Access> {
  const access = await getAccess(establishmentId);
  if (!access) redirect("/app");
  if (action && !can(access.member.role, action)) redirect(`/app/${establishmentId}`);
  return access;
}

/** Pour une action : même contrôle, mais lève une erreur au lieu de rediriger. */
export async function assertAccess(establishmentId: string, action: Action): Promise<Access> {
  const access = await getAccess(establishmentId);
  if (!access || !can(access.member.role, action)) {
    throw new Error("Vous n'avez pas le droit de faire cela.");
  }
  return access;
}
