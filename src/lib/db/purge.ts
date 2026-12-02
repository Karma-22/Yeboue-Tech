import "server-only";

import { FieldValue, type CollectionReference, type Query } from "firebase-admin/firestore";
import { assertWritable, db, isDocId, one } from "./core";
import { expectDrop, type Counts } from "./system";
import type { Establishment, Subscription } from "./types";

/*
 * Effacer pour de bon. Deux choses seulement s'effacent : un restaurant marqué
 * « test », et un établissement resté 30 jours à la corbeille (ou un compte sans
 * établissement, à sa demande). Le contrôle est ici, dans la base : aucun écran
 * ne peut le contourner.
 */

export const TRASH_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

const establishments = () => db().collection("establishments");
const SUBCOLLECTIONS = ["members", "categories", "items", "zones", "tables", "tabs", "orders", "pushDevices", "reviews", "stats"] as const;

export class PurgeRefusedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PurgeRefusedError";
  }
}

async function erase(query: CollectionReference | Query): Promise<number> {
  let erased = 0;
  for (;;) {
    const found = await query.limit(400).get();
    if (found.empty) return erased;
    const batch = db().batch();
    found.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
    erased += found.size;
  }
}

export function canPurge(establishment: Pick<Establishment, "test" | "deletedAt">, now: number): boolean {
  if (establishment.test) return true;
  return Boolean(establishment.deletedAt) && now - establishment.deletedAt! >= TRASH_DAYS * DAY;
}

/** Efface un établissement, tout ce qu'il contient, et ses adresses. Les paiements d'un vrai client restent : c'est de la comptabilité. */
export async function purgeEstablishment(id: string): Promise<void> {
  await assertWritable();
  const ref = establishments().doc(id);
  const establishment = isDocId(id) ? one<Omit<Establishment, "id">>(await ref.get()) : null;
  if (!establishment) throw new PurgeRefusedError("Cet établissement n'existe plus.");
  if (!canPurge(establishment, Date.now())) {
    throw new PurgeRefusedError(`Seul un restaurant de test, ou un établissement resté ${TRASH_DAYS} jours à la corbeille, peut être effacé.`);
  }
  await expectDrop(async () => {
    const dropped: Counts = {};
    const members = await ref.collection("members").get();
    for (const member of members.docs) {
      await db().collection("users").doc(member.id).set({ establishmentIds: FieldValue.arrayRemove(id) }, { merge: true });
    }
    for (const name of SUBCOLLECTIONS) dropped[name] = await erase(ref.collection(name));
    dropped.slugs = await erase(db().collection("slugs").where("establishmentId", "==", id));
    await erase(db().collection("invitations").where("establishmentId", "==", id));
    dropped.helpRequests = await erase(db().collection("helpRequests").where("establishmentId", "==", id));
    if (establishment.test) {
      dropped.payments = await erase(db().collection("payments").where("establishmentId", "==", id));
      dropped.paymentClaims = await erase(db().collection("paymentClaims").where("establishmentId", "==", id));
    }
    await db().collection("adminFiles").doc(id).delete();
    await ref.delete();
    dropped.establishments = 1;
    return dropped;
  });
}

async function testOnly(id: string): Promise<Establishment> {
  const establishment = isDocId(id) ? one<Omit<Establishment, "id">>(await establishments().doc(id).get()) : null;
  if (!establishment?.test) throw new PurgeRefusedError("Ce n'est pas un restaurant de test.");
  return establishment;
}

/** Remet un restaurant de test à zéro : plus de commandes, d'additions, d'avis ni de chiffres. La carte et les tables restent. */
export async function resetTest(id: string): Promise<void> {
  await assertWritable();
  await testOnly(id);
  const ref = establishments().doc(id);
  await expectDrop(async () => {
    const dropped: Counts = {};
    for (const name of ["tabs", "orders", "reviews", "stats"] as const) dropped[name] = await erase(ref.collection(name));
    const tables = await ref.collection("tables").get();
    const batch = db().batch();
    tables.docs.forEach((doc) => batch.update(doc.ref, { openTabs: FieldValue.delete() }));
    await batch.commit();
    return dropped;
  });
}

/** Pose un abonnement quelconque sur un restaurant de test, pour essayer chaque état. Refuse tout autre établissement. */
export async function setTestSubscription(id: string, subscription: Subscription): Promise<Establishment> {
  await assertWritable();
  const establishment = await testOnly(id);
  await establishments().doc(id).update({ subscription, updatedAt: Date.now() });
  return establishment;
}

/** Efface la fiche d'un compte qui n'a plus d'établissement. Le compte lui-même est effacé par Firebase Auth. */
export async function purgeUser(userId: string): Promise<void> {
  await assertWritable();
  const ref = db().collection("users").doc(userId);
  const profile = await ref.get();
  if (!profile.exists) return;
  if (((profile.get("establishmentIds") as string[] | undefined) ?? []).length > 0) {
    throw new PurgeRefusedError("Ce compte a encore un établissement : donnez-le à quelqu'un, ou mettez-le à la corbeille d'abord.");
  }
  await expectDrop(async () => {
    await ref.delete();
    for (const purpose of ["verify", "reset", "admin"]) await db().collection("emailCodes").doc(`${userId}_${purpose}`).delete();
    return { users: 1 };
  });
}
