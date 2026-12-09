import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { DEFAULT_ACCENT, DEFAULT_TEMPLATE } from "@/config/templates";
import { assertWritable, db, many, one } from "./core";
import { removeDevicesOf } from "./push";
import type { Establishment, EstablishmentType, Member, Role, Subscription, UserProfile } from "./types";

const establishments = () => db().collection("establishments");
const slugs = () => db().collection("slugs");
const members = (establishmentId: string) => establishments().doc(establishmentId).collection("members");

type EstablishmentData = Omit<Establishment, "id">;

/** L'adresse demandée est déjà prise par un autre établissement. */
export class SlugTakenError extends Error {
  constructor(slug: string) {
    super(`L'adresse « ${slug} » est déjà prise.`);
    this.name = "SlugTakenError";
  }
}

export async function getEstablishment(id: string): Promise<Establishment | null> {
  return one<EstablishmentData>(await establishments().doc(id).get());
}

/** Trouve un établissement par son adresse, en suivant l'ancienne adresse s'il a été renommé. */
export async function getEstablishmentBySlug(slug: string): Promise<Establishment | null> {
  const entry = await slugs().doc(slug).get();
  if (!entry.exists) return null;
  const { establishmentId } = entry.data() as { establishmentId: string };
  return getEstablishment(establishmentId);
}

export async function isSlugFree(slug: string): Promise<boolean> {
  return !(await slugs().doc(slug).get()).exists;
}

interface NewEstablishment {
  name: string;
  slug: string;
  type: EstablishmentType;
  district: string;
  whatsapp: string;
  owner: UserProfile;
  /** Un restaurant d'essai de l'administration. */
  test?: boolean;
}

/**
 * Crée l'établissement, réserve son adresse et inscrit son propriétaire, en
 * une seule opération : soit tout existe, soit rien.
 */
export async function createEstablishment(input: NewEstablishment): Promise<Establishment> {
  await assertWritable();
  const ref = establishments().doc();
  const now = Date.now();
  const data: EstablishmentData = {
    name: input.name,
    slug: input.slug,
    type: input.type,
    ownerId: input.owner.id,
    description: "",
    address: "",
    district: input.district,
    city: "Abidjan",
    phone: input.whatsapp,
    whatsapp: input.whatsapp,
    hours: "",
    logoUrl: null,
    coverUrl: null,
    template: DEFAULT_TEMPLATE,
    accentColor: DEFAULT_ACCENT,
    english: false,
    googleReviewUrl: "",
    published: false,
    subscription: null,
    setupStep: 2,
    ...(input.test ? { test: true } : {}),
    createdAt: now,
    updatedAt: now,
  };
  const owner: Omit<Member, "userId"> = {
    role: "owner",
    name: `${input.owner.firstName} ${input.owner.lastName}`.trim(),
    email: input.owner.email,
    addedAt: now,
  };

  await db().runTransaction(async (transaction) => {
    const slugRef = slugs().doc(input.slug);
    if ((await transaction.get(slugRef)).exists) throw new SlugTakenError(input.slug);
    transaction.set(slugRef, { establishmentId: ref.id });
    transaction.set(ref, data);
    transaction.set(members(ref.id).doc(input.owner.id), owner);
    transaction.update(db().collection("users").doc(input.owner.id), {
      establishmentIds: FieldValue.arrayUnion(ref.id),
    });
  });

  return { ...data, id: ref.id };
}

export async function updateEstablishment(
  id: string,
  patch: Partial<Omit<EstablishmentData, "slug" | "ownerId" | "createdAt">>,
): Promise<void> {
  await assertWritable();
  await establishments().doc(id).update({ ...patch, updatedAt: Date.now() });
}

export async function setSubscription(id: string, subscription: Subscription): Promise<void> {
  await assertWritable();
  await establishments().doc(id).update({ subscription, updatedAt: Date.now() });
}

export async function listEstablishmentsOf(user: UserProfile): Promise<Establishment[]> {
  if (user.establishmentIds.length === 0) return [];
  const snapshots = await db().getAll(...user.establishmentIds.map((id) => establishments().doc(id)));
  return snapshots
    .map((snapshot) => one<EstablishmentData>(snapshot))
    .filter((establishment): establishment is Establishment => establishment !== null && !establishment.deletedAt);
}

/** Tous les établissements, du plus récent au plus ancien. Réservé à l'administration. */
export async function listAllEstablishments(limit = 500): Promise<Establishment[]> {
  return many<EstablishmentData>(await establishments().orderBy("createdAt", "desc").limit(limit).get());
}

/**
 * Change l'adresse d'une page. L'ancienne reste réservée à l'établissement et y
 * mène toujours : un QR Code déjà imprimé continue de marcher.
 */
export async function renameSlug(id: string, slug: string): Promise<{ previous: string }> {
  await assertWritable();
  return db().runTransaction(async (transaction) => {
    const ref = establishments().doc(id);
    const [current, taken] = await Promise.all([transaction.get(ref), transaction.get(slugs().doc(slug))]);
    if (!current.exists) throw new Error("Cet établissement n'existe plus.");
    // Revenir à une de ses anciennes adresses est permis.
    if (taken.exists && taken.get("establishmentId") !== id) throw new SlugTakenError(slug);
    transaction.set(slugs().doc(slug), { establishmentId: id });
    transaction.update(ref, { slug, updatedAt: Date.now() });
    return { previous: current.get("slug") as string };
  });
}

/** Donne l'établissement à une autre personne. L'ancien propriétaire en devient gérant, ou le quitte. */
export async function transferOwnership(id: string, to: UserProfile, keepFormer: boolean): Promise<void> {
  await assertWritable();
  const ref = establishments().doc(id);
  await db().runTransaction(async (transaction) => {
    const current = one<EstablishmentData>(await transaction.get(ref));
    if (!current) throw new Error("Cet établissement n'existe plus.");
    const former = current.ownerId;
    if (former === to.id) return;
    transaction.update(ref, { ownerId: to.id, updatedAt: Date.now() });
    transaction.set(members(id).doc(to.id), {
      role: "owner",
      name: `${to.firstName} ${to.lastName}`.trim(),
      email: to.email,
      addedAt: Date.now(),
    });
    transaction.update(db().collection("users").doc(to.id), { establishmentIds: FieldValue.arrayUnion(id) });
    if (keepFormer) transaction.set(members(id).doc(former), { role: "manager" }, { merge: true });
    else {
      transaction.delete(members(id).doc(former));
      transaction.set(db().collection("users").doc(former), { establishmentIds: FieldValue.arrayRemove(id) }, { merge: true });
    }
  });
}

/** La corbeille : la page est hors ligne, rien n'est effacé, et tout peut revenir. */
export async function setTrashed(id: string, trashed: boolean): Promise<void> {
  await assertWritable();
  await establishments().doc(id).update({ deletedAt: trashed ? Date.now() : null, updatedAt: Date.now() });
}

/** Les essais des inscrits d'avant l'ouverture suivent sa date : on les déplace tous. Rend les adresses de leurs pages. */
export async function moveEarlyTrials(trialEndsAt: number): Promise<string[]> {
  await assertWritable();
  const all = await establishments().where("subscription.early", "==", true).get();
  const waiting = many<EstablishmentData>(all).filter(({ subscription }) => subscription && subscription.periodEndsAt === null);
  for (let start = 0; start < waiting.length; start += 400) {
    const batch = db().batch();
    waiting.slice(start, start + 400).forEach(({ id }) => batch.update(establishments().doc(id), { "subscription.trialEndsAt": trialEndsAt }));
    await batch.commit();
  }
  return waiting.map(({ slug }) => slug);
}

/* ——— Équipe ——— */

export async function getMember(establishmentId: string, userId: string): Promise<Member | null> {
  const snapshot = await members(establishmentId).doc(userId).get();
  if (!snapshot.exists) return null;
  return { ...(snapshot.data() as Omit<Member, "userId">), userId: snapshot.id };
}

/** Les établissements d'une personne, et ce qu'elle y est. Corbeille comprise. */
export async function listMembershipsOf(user: UserProfile): Promise<{ establishment: Establishment; member: Member | null }[]> {
  const found = await Promise.all(
    user.establishmentIds.map(async (id) => ({ establishment: await getEstablishment(id), member: await getMember(id, user.id) })),
  );
  return found.filter((entry): entry is { establishment: Establishment; member: Member | null } => entry.establishment !== null);
}

export async function listMembers(establishmentId: string): Promise<Member[]> {
  const snapshot = await members(establishmentId).orderBy("addedAt", "asc").get();
  return snapshot.docs.map((doc) => ({ ...(doc.data() as Omit<Member, "userId">), userId: doc.id }));
}

/** L'équipe a-t-elle quelqu'un à ce rôle ? Une seule lecture. */
export async function hasRole(establishmentId: string, role: Role): Promise<boolean> {
  return !(await members(establishmentId).where("role", "==", role).limit(1).get()).empty;
}

export async function addMember(
  establishmentId: string,
  user: UserProfile,
  role: Exclude<Role, "owner">,
): Promise<void> {
  await assertWritable();
  const batch = db().batch();
  batch.set(members(establishmentId).doc(user.id), {
    role,
    name: `${user.firstName} ${user.lastName}`.trim(),
    email: user.email,
    addedAt: Date.now(),
  });
  batch.update(db().collection("users").doc(user.id), {
    establishmentIds: FieldValue.arrayUnion(establishmentId),
  });
  await batch.commit();
}

export async function removeMember(establishmentId: string, userId: string): Promise<void> {
  await assertWritable();
  // Ses téléphones d'abord : même si la suite échoue, il ne reçoit plus les commandes.
  await removeDevicesOf(establishmentId, userId);
  const batch = db().batch();
  batch.delete(members(establishmentId).doc(userId));
  batch.update(db().collection("users").doc(userId), {
    establishmentIds: FieldValue.arrayRemove(establishmentId),
  });
  await batch.commit();
}

export async function setMemberRole(
  establishmentId: string,
  userId: string,
  role: Exclude<Role, "owner">,
): Promise<void> {
  await assertWritable();
  await members(establishmentId).doc(userId).update({ role });
}
