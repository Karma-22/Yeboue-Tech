"use server";

import { refresh } from "next/cache";
import { trace } from "@/lib/admin/log";
import { newsAddress } from "@/lib/admin/notify";
import { requireAdmin } from "@/lib/auth/admin";
import { clearErrors } from "@/lib/db/platform";
import { deviceId, removeAdminPush, saveAdminPush } from "@/lib/db/push";
import { countDocuments, lockDatabase } from "@/lib/db/system";
import { maskSecrets } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { pushAdmin, pushPublicKey } from "@/lib/push/notify";
import { pushDeviceSchema } from "@/lib/push/schema";
import { WATCHED } from "@/lib/security/watch";

/* Les boutons de « Santé du site ». */

interface Result {
  ok: boolean;
  message?: string;
}

/** Un vrai e-mail, à l'adresse du fondateur. S'il ne part pas, la raison s'affiche. */
export async function sendTestEmail(): Promise<Result> {
  const admin = await requireAdmin("health");
  const to = (await newsAddress()) ?? admin.session.email;
  try {
    await sendEmail({
      to,
      subject: "Essai : les e-mails partent",
      title: "Tout marche.",
      intro: "Si vous lisez ce message, les codes d'inscription arrivent aussi chez vos clients.",
      outro: "Envoyé depuis Administration, Santé du site.",
    });
    return { ok: true, message: `Parti à ${to}. S'il n'est pas là dans une minute, regardez les indésirables.` };
  } catch (error) {
    return { ok: false, message: maskSecrets(error instanceof Error ? error.message : String(error)) };
  }
}

export async function sendTestPush(): Promise<Result> {
  await requireAdmin("health");
  const heard = await pushAdmin({ title: "Essai de notification", body: "Votre téléphone reçoit bien les alertes de l'administration.", tag: "essai-admin", url: "/admin" });
  return heard > 0 ? { ok: true, message: `Téléphones prévenus : ${heard}.` } : { ok: false, message: "Aucun téléphone ne l'a reçue. Activez-les d'abord." };
}

/** Ce téléphone recevra les inscriptions, les paiements annoncés et les demandes d'aide. */
export async function addAdminPush(device: unknown): Promise<Result> {
  const admin = await requireAdmin("home");
  const parsed = pushDeviceSchema.safeParse(device);
  if (!parsed.success || pushPublicKey() === null) return { ok: false, message: "Ce téléphone n'a pas pu être enregistré." };
  const saved = await saveAdminPush({ ...parsed.data, userId: admin.session.userId, createdAt: Date.now() });
  return saved ? { ok: true } : { ok: false, message: "Trop de téléphones sont déjà enregistrés." };
}

export async function removePush(endpoint: string): Promise<Result> {
  await requireAdmin("home");
  await removeAdminPush(deviceId(String(endpoint)));
  return { ok: true };
}

export async function forgetErrors(): Promise<Result> {
  const admin = await requireAdmin("health");
  const count = await clearErrors();
  await trace(admin, { action: "Liste des erreurs vidée", targetId: "sante", details: `${count}` });
  refresh();
  return { ok: true };
}

/**
 * Le bouton d'urgence : plus rien ne s'écrit ni ne s'efface depuis le site ; les
 * cartes restent visibles. Il se lève depuis l'ordinateur du fondateur
 * (npm run verrou), jamais d'ici : qui aurait pris l'administration ne peut pas l'ouvrir.
 */
export async function lockNow(): Promise<Result> {
  const admin = await requireAdmin("health");
  await trace(admin, { action: "Base verrouillée à la main", targetId: "sante", details: "" });
  const counts = await countDocuments(Object.keys(WATCHED));
  await lockDatabase(`Verrouillée à la main par ${admin.name}.`, { before: counts, after: counts });
  refresh();
  return { ok: true, message: "La base est verrouillée." };
}
