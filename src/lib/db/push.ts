import "server-only";

import { createHash } from "node:crypto";
import type { PushTarget } from "@/lib/push/web-push";
import { assertWritable, db, many } from "./core";

/* Les appareils du personnel qui reçoivent les commandes en notification (ARCHITECTURE.md §6.6). */

export interface PushDevice extends PushTarget {
  id: string;
  userId: string;
  /** « Chrome sur Android » : pour s'y retrouver dans la liste. */
  label: string;
  createdAt: number;
}

const devices = (establishmentId: string) => db().collection("establishments").doc(establishmentId).collection("pushDevices");

/** Un appareil n'a qu'une adresse : son empreinte sert d'identifiant, et s'abonner deux fois ne le compte qu'une. */
export const deviceId = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex").slice(0, 32);

/** Au-delà, c'est une erreur ou un abus : une équipe n'a pas autant de téléphones. */
const MAX_DEVICES = 60;

export async function saveDevice(establishmentId: string, device: Omit<PushDevice, "id">): Promise<boolean> {
  await assertWritable();
  const ref = devices(establishmentId).doc(deviceId(device.endpoint));
  if (!(await ref.get()).exists && (await devices(establishmentId).count().get()).data().count >= MAX_DEVICES) return false;
  await ref.set(device);
  return true;
}

export async function listDevices(establishmentId: string): Promise<PushDevice[]> {
  return many<Omit<PushDevice, "id">>(await devices(establishmentId).limit(MAX_DEVICES).get());
}

export async function removeDevice(establishmentId: string, id: string): Promise<void> {
  await assertWritable();
  await devices(establishmentId).doc(id).delete();
}

/* ——— Les appareils de l'administration : inscriptions, paiements annoncés, demandes d'aide. ——— */

const adminPush = () => db().collection("adminPush");

export async function saveAdminPush(device: Omit<PushDevice, "id">): Promise<boolean> {
  await assertWritable();
  const ref = adminPush().doc(deviceId(device.endpoint));
  if (!(await ref.get()).exists && (await adminPush().count().get()).data().count >= MAX_DEVICES) return false;
  await ref.set(device);
  return true;
}

export async function listAdminPush(): Promise<PushDevice[]> {
  return many<Omit<PushDevice, "id">>(await adminPush().limit(MAX_DEVICES).get());
}

export async function removeAdminPush(id: string): Promise<void> {
  await assertWritable();
  await adminPush().doc(id).delete();
}

/** Quelqu'un quitte l'équipe : ses téléphones ne reçoivent plus rien. */
export async function removeDevicesOf(establishmentId: string, userId: string): Promise<void> {
  await assertWritable();
  const batch = db().batch();
  (await devices(establishmentId).where("userId", "==", userId).get()).docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
}
