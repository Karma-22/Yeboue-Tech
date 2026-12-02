import "server-only";

import { site } from "@/config/site";
import { getFounder } from "@/lib/db/team";
import type { UserProfile } from "@/lib/db/types";
import { trySendEmail } from "@/lib/email/send";
import { pushAdmin } from "@/lib/push/notify";
import { getSettings } from "@/lib/settings/load";
import { formatPhone } from "@/lib/utils/phone";

/*
 * Prévenir le fondateur de ce qui se passe : une inscription, un restaurant en
 * ligne, un paiement annoncé, une demande d'aide. Par e-mail, et sur les
 * téléphones inscrits dans « Santé du site ». À appeler avec `after()` : la
 * personne qui a fait le geste n'attend pas, et rien n'échoue pour elle.
 */

export interface News {
  title: string;
  /** Une ligne, pour la notification du téléphone. */
  body: string;
  lines: string[];
  /** La page d'administration à ouvrir. */
  path: string;
  /** Deux nouvelles de même étiquette se remplacent sur le téléphone. */
  tag: string;
}

/** L'adresse qui reçoit les nouvelles, ou `null` si personne n'a encore ouvert l'administration. */
export async function newsAddress(): Promise<string | null> {
  const { notifyEmail } = await getSettings();
  return notifyEmail || ((await getFounder())?.email ?? null);
}

export async function tellFounder(news: News): Promise<void> {
  try {
    if (!(await getSettings()).notify) return;
    const to = await newsAddress();
    await Promise.all([
      pushAdmin({ title: news.title, body: news.body, tag: news.tag, url: news.path }),
      to &&
        trySendEmail({
          to,
          subject: `${news.title} — ${news.body}`.slice(0, 140),
          title: news.title,
          intro: news.body,
          lines: news.lines,
          action: { label: "Ouvrir l'administration", url: `${site.url}${news.path}` },
          outro: "Ces messages s'arrêtent d'un geste, dans Administration, Réglages.",
          footnote: `Message automatique de ${site.name}.`,
        }),
    ]);
  } catch (error) {
    console.error("Le fondateur n'a pas été prévenu :", error instanceof Error ? error.message : error);
  }
}

export function signupNews(user: Pick<UserProfile, "id" | "firstName" | "lastName" | "email" | "phone">, by: "code" | "google"): News {
  const name = `${user.firstName} ${user.lastName}`.trim();
  return {
    title: "Nouvelle inscription",
    body: name || user.email,
    lines: [`Nom : ${name || "pas donné"}`, `Téléphone : ${user.phone ? formatPhone(user.phone) : "pas encore donné"}`, `E-mail : ${user.email}`, `Par : ${by === "google" ? "Google" : "code reçu par e-mail"}`],
    path: `/admin/comptes/${user.id}`,
    tag: `inscription-${user.id}`,
  };
}
