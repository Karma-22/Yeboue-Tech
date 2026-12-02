import "server-only";

import { randomBytes } from "node:crypto";
import { assertWritable, db, many, one } from "./core";
import type { AdminLog, Invitation, Payment, Role } from "./types";

/* Invitations d'équipe, paiements et journal de l'administration. */

const invitations = () => db().collection("invitations");
const payments = () => db().collection("payments");
const adminLogs = () => db().collection("adminLogs");

const WEEK = 7 * 24 * 60 * 60 * 1000;

export async function createInvitation(input: {
  establishmentId: string;
  establishmentName: string;
  /** « owner » : l'administration a préparé ce restaurant, et le remet à son propriétaire. */
  role: Role;
  email: string;
  /** Combien de temps l'invitation reste valable. Sans rien : sept jours. */
  validMs?: number;
}): Promise<Invitation> {
  await assertWritable();
  // Le code est long et tiré au hasard : il ne se devine pas.
  const code = randomBytes(18).toString("base64url");
  const { validMs = WEEK, ...rest } = input;
  const data = { ...rest, expiresAt: Date.now() + validMs, usedAt: null };
  await invitations().doc(code).set(data);
  return { ...data, code };
}

export async function getInvitation(code: string): Promise<Invitation | null> {
  const snapshot = await invitations().doc(code).get();
  if (!snapshot.exists) return null;
  return { ...(snapshot.data() as Omit<Invitation, "code">), code };
}

export async function listInvitations(establishmentId: string): Promise<Invitation[]> {
  const snapshot = await invitations().where("establishmentId", "==", establishmentId).get();
  return snapshot.docs
    .map((doc) => ({ ...(doc.data() as Omit<Invitation, "code">), code: doc.id }))
    .filter((invitation) => invitation.usedAt === null && invitation.expiresAt > Date.now() && invitation.role !== "owner");
}

export async function markInvitationUsed(code: string): Promise<void> {
  await assertWritable();
  await invitations().doc(code).update({ usedAt: Date.now() });
}

export async function deleteInvitation(code: string): Promise<void> {
  await assertWritable();
  await invitations().doc(code).delete();
}

export async function recordPayment(payment: Omit<Payment, "id" | "createdAt">): Promise<Payment> {
  await assertWritable();
  const data = { ...payment, createdAt: Date.now() };
  const ref = await payments().add(data);
  return { ...data, id: ref.id };
}

export async function listPayments(limit = 200): Promise<Payment[]> {
  return many<Omit<Payment, "id">>(await payments().orderBy("createdAt", "desc").limit(limit).get());
}

export async function listPaymentsOf(establishmentId: string): Promise<Payment[]> {
  const snapshot = await payments().where("establishmentId", "==", establishmentId).get();
  return many<Omit<Payment, "id">>(snapshot).sort((a, b) => b.createdAt - a.createdAt);
}

export async function getPayment(id: string): Promise<Payment | null> {
  return one<Omit<Payment, "id">>(await payments().doc(id).get());
}

/** Inscrit une action d'administration au journal. Rien ne s'y efface. */
export async function logAdminAction(entry: Omit<AdminLog, "id" | "createdAt">): Promise<void> {
  await assertWritable();
  await adminLogs().add({ ...entry, createdAt: Date.now() });
}

export async function listAdminLogs(limit = 200): Promise<AdminLog[]> {
  return many<Omit<AdminLog, "id">>(await adminLogs().orderBy("createdAt", "desc").limit(limit).get());
}
