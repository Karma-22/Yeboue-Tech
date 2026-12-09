import "server-only";

import { site } from "@/config/site";
import { isLockedError } from "@/lib/db/core";
import { listMembers } from "@/lib/db/establishments";
import { listAdminPush, listDevices, removeAdminPush, removeDevice, type PushDevice } from "@/lib/db/push";
import type { Order } from "@/lib/db/types";
import { audienceOf } from "@/lib/orders/stations";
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
 * Ce qui fait sonner l'équipe. `taken` : une commande prise de vive voix par un
 * membre de l'équipe ; `ready` : la cuisine l'a dite prête.
 */
export type StaffNews = "new" | "added" | "nudge" | "cancelled" | "taken" | "ready";

/**
 * Annonce une commande aux téléphones de ceux qu'elle concerne (ARCHITECTURE.md
 * §6.6) : la cuisine et les responsables pour une commande, les serveurs quand
 * elle est prête. `author` : celui qui l'a prise, qui n'a pas besoin qu'on le
 * prévienne. Ne fait jamais échouer l'appelant : la commande est déjà
 * enregistrée, et l'écran l'affiche de toute façon.
 */
export async function notifyStaff(order: Order, reason: StaffNews, author?: string): Promise<void> {
  try {
    if (!privateKey()) return;
    const devices = await listDevices(order.establishmentId);
    if (devices.length === 0) return;
    const members = await listMembers(order.establishmentId);
    const told = audienceOf(members, reason === "ready" ? "floor" : "kitchen");
    if (author) told.delete(author);
    const cooks = new Set(members.filter((member) => member.role === "kitchen").map((member) => member.userId));
    const reached = devices.filter((device) => told.has(device.userId));
    // La cuisine ne voit pas les prix : elle prépare, elle n'encaisse pas.
    const title = (priced: boolean) => {
      const price = priced ? ` : ${formatPrice(order.total)}` : "";
      return {
        new: `${order.tableLabel}${price || " : nouvelle commande"}`,
        added: `${order.tableLabel} a ajouté un plat${price}`,
        nudge: `${order.tableLabel} attend toujours`,
        cancelled: `${order.tableLabel} a annulé`,
        taken: `${order.tableLabel} : commande prise par le serveur`,
        ready: `${order.tableLabel} : c'est prêt`,
      }[reason];
    };
    const forget = (id: string) => removeDevice(order.establishmentId, id);
    const message = { body: summary(order), tag: `commande-${order.id}`, url: `/app/${order.establishmentId}/commandes` };
    await Promise.all([
      deliver(reached.filter((device) => cooks.has(device.userId)), { ...message, title: title(false) }, forget),
      deliver(reached.filter((device) => !cooks.has(device.userId)), { ...message, title: title(true) }, forget),
    ]);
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
