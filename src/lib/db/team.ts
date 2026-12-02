import "server-only";

import { assertWritable, db, isDocId, many, one } from "./core";
import type { AdminDevice, TeamMember } from "./types";

/* L'équipe de l'administration : ses collaborateurs, et les appareils qui l'ouvrent (ARCHITECTURE.md §3.2). */

const devices = () => db().collection("adminDevices");
const team = () => db().collection("adminTeam");

type DeviceData = Omit<AdminDevice, "id">;

export async function getDevice(id: string): Promise<AdminDevice | null> {
  return isDocId(id) ? one<DeviceData>(await devices().doc(id).get()) : null;
}

export async function saveAdminDevice({ id, ...data }: AdminDevice): Promise<void> {
  await assertWritable();
  await devices().doc(id).set(data);
}

const TOUCH_EVERY_MS = 10 * 60 * 1000;

/** Note que l'appareil vient de servir, au plus toutes les dix minutes. Base verrouillée : on s'en passe. */
export async function touchDevice(device: AdminDevice, now: number): Promise<void> {
  if (now - device.lastSeenAt < TOUCH_EVERY_MS) return;
  try {
    await assertWritable();
    await devices().doc(device.id).update({ lastSeenAt: now });
  } catch {
    // Ce n'est qu'une heure dans une liste : rien ne doit s'arrêter pour elle.
  }
}

export async function listDevicesOf(userId?: string): Promise<AdminDevice[]> {
  const snapshot = userId ? await devices().where("userId", "==", userId).get() : await devices().limit(200).get();
  return many<DeviceData>(snapshot).sort((a, b) => b.lastSeenAt - a.lastSeenAt);
}

export async function removeAdminDevice(id: string): Promise<void> {
  await assertWritable();
  if (isDocId(id)) await devices().doc(id).delete();
}

export async function removeAdminDevicesOf(userId: string): Promise<void> {
  await assertWritable();
  const batch = db().batch();
  (await devices().where("userId", "==", userId).get()).docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
}

export async function listTeam(): Promise<TeamMember[]> {
  const snapshot = await team().get();
  return snapshot.docs.map((doc) => ({ ...(doc.data() as Omit<TeamMember, "userId">), userId: doc.id }));
}

export async function saveTeamMember({ userId, ...data }: TeamMember): Promise<void> {
  await assertWritable();
  await team().doc(userId).set(data);
}

export async function removeTeamMember(userId: string): Promise<void> {
  await assertWritable();
  if (isDocId(userId)) await team().doc(userId).delete();
}

/* ——— Le fondateur ——— */

const founder = () => db().collection("settings").doc("founder");

/** À qui écrire quand les réglages ne donnent pas d'adresse : le dernier fondateur qui a ouvert l'administration. */
export async function getFounder(): Promise<{ userId: string; email: string } | null> {
  const snapshot = await founder().get();
  return snapshot.exists ? (snapshot.data() as { userId: string; email: string }) : null;
}

export async function rememberFounder(userId: string, email: string): Promise<void> {
  await assertWritable();
  await founder().set({ userId, email });
}
