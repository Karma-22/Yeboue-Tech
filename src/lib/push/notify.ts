import "server-only";

import { site } from "@/config/site";
import { isLockedError } from "@/lib/db/core";
import { listAdminPush, listDevices, removeAdminPush, removeDevice, type PushDevice } from "@/lib/db/push";
import type { Order } from "@/lib/db/types";
import { groupLines } from "@/lib/orders/tab";
import { formatPrice } from "@/lib/utils/format";
import { publicKeyOf, push } from "./web-push";

/* Prévenir le personnel d'une commande, même téléphone verrouillé (ARCHITECTURE.md §6.6). */

/** Notre clé secrète : 32 octets au hasard (« npm run secret »). Absente : les notifications sont éteintes. */
function privateKey(): string | null {
  const value = process.env.PUSH_PRIVATE_KEY?.trim();
  return value && Buffer.from(value, "base64url").length === 32 ? value : null;
}

/** La clé publique à donner au navigateur pour s'abonner, ou `null` si les notifications ne sont pas réglées. */
export function pushPublicKey(): string | null {
  const key = privateKey();
  return key ? publicKeyOf(key) : null;
}

/** Ce que reçoit public/sw.js. */
interface StaffMessage {
  title: string;
  body: string;
  /** Deux messages qui portent la même étiquette se remplacent, au lieu de s'empiler. */
  tag: string;
  url: string;
}

async function deliver(devices: PushDevice[], message: StaffMessage, forget: (id: string) => Promise<void>): Promise<number> {
  const key = privateKey();
  if (!key) return 0;
  // Un lien vers le site : c'est ce qu'on donne aux services de notifications pour nous joindre.
  const subject = site.url.startsWith("https://") ? site.url : "https://yeboue-tech.vercel.app";
  const results = await Promise.all(
    devices.map(async (device) => {
      const result = await push(device, message, { privateKey: key, subject });
      if (result === "gone") {
        await forget(device.id).catch((error) => {
          if (!isLockedError(error)) throw error;
        });
      }
      return result;
    }),
  );
  return results.filter((result) => result === "sent").length;
}

/** La commande en une ligne : « 2 × Alloco, 1 × Bissap ». */
const summary = (order: Pick<Order, "lines" | "note">) =>
  [groupLines(order.lines).map((line) => `${line.quantity} × ${line.name}`).join(", "), order.note ? `« ${order.note} »` : ""].filter(Boolean).join("\n");

/**
 * Annonce une commande à tous les appareils de l'équipe. Ne fait jamais échouer
 * l'appelant : la commande est déjà enregistrée, et l'écran l'affiche de toute façon.
 */
export async function notifyStaff(order: Order, reason: "new" | "added" | "nudge" | "cancelled"): Promise<void> {
  try {
    if (!privateKey()) return;
    const devices = await listDevices(order.establishmentId);
    if (devices.length === 0) return;
    const title = {
      new: `${order.tableLabel} : ${formatPrice(order.total)}`,
      added: `${order.tableLabel} a ajouté un plat : ${formatPrice(order.total)}`,
      nudge: `${order.tableLabel} attend toujours`,
      cancelled: `${order.tableLabel} a annulé`,
    }[reason];
    await deliver(
      devices,
      { title, body: summary(order), tag: `commande-${order.id}`, url: `/app/${order.establishmentId}/commandes` },
      (id) => removeDevice(order.establishmentId, id),
    );
  } catch (error) {
    console.error("Notification non envoyée :", error instanceof Error ? error.message : error);
  }
}

/** L'essai que le personnel lance lui-même, pour vérifier que son téléphone sonne. */
export async function notifyTest(establishmentId: string, device: PushDevice): Promise<boolean> {
  const sent = await deliver(
    [device],
    {
      title: "Tout marche",
      body: "Vos commandes arriveront ici, même téléphone verrouillé.",
      tag: "essai",
      url: `/app/${establishmentId}/commandes`,
    },
    (id) => removeDevice(establishmentId, id),
  );
  return sent === 1;
}

/** Prévient les téléphones de l'administration. Rend le nombre de ceux qui l'ont reçu ; ne fait jamais échouer l'appelant. */
export async function pushAdmin(message: StaffMessage): Promise<number> {
  try {
    if (!privateKey()) return 0;
    return await deliver(await listAdminPush(), message, removeAdminPush);
  } catch (error) {
    console.error("Notification non envoyée :", error instanceof Error ? error.message : error);
    return 0;
  }
}
