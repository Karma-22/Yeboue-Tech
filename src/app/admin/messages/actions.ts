"use server";

import { refresh, updateTag } from "next/cache";
import { after } from "next/server";
import { site } from "@/config/site";
import { isFor } from "@/lib/admin/announcements";
import { trace } from "@/lib/admin/log";
import { requireAdmin } from "@/lib/auth/admin";
import { panelState } from "@/lib/billing/panel";
import { ANNOUNCEMENTS_TAG } from "@/lib/db/core";
import { answerHelp, getHelp, setHelpStatus } from "@/lib/db/crm";
import { listAllEstablishments } from "@/lib/db/establishments";
import { createAnnouncement, endAnnouncement, listAnnouncements, markAnnouncementMailed } from "@/lib/db/settings";
import type { Announcement } from "@/lib/db/types";
import { getUser } from "@/lib/db/users";
import { trySendEmail } from "@/lib/email/send";
import { getCatalog } from "@/lib/settings/load";
import { announcementSchema, answerSchema, parseForm, type FormState } from "@/lib/validation/forms";

/* Répondre aux gérants, et leur parler à tous. */

interface Result {
  ok: boolean;
  message?: string;
}

/** La réponse s'affiche dans l'espace du gérant, et part par e-mail. */
export async function answer(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("messages");
  const parsed = parseForm(answerSchema, formData);
  if ("state" in parsed) return parsed.state;
  const request = await getHelp(id);
  if (!request) return { message: "Cette demande n'existe plus." };
  await answerHelp(id, parsed.data.answer);
  await trace(admin, { action: "Réponse envoyée", targetId: request.establishmentId, details: `${request.establishmentName} : ${request.subject}` });
  const user = await getUser(request.userId);
  const sent =
    user?.email &&
    (await trySendEmail({
      to: user.email,
      subject: `Réponse : ${request.subject}`,
      title: "Nous avons répondu à votre question.",
      intro: parsed.data.answer,
      action: { label: "Ouvrir mon espace", url: `${site.url}/app/${request.establishmentId}/aide` },
      outro: `Votre question : « ${request.subject} ».`,
    }));
  refresh();
  return { ok: true, message: sent ? "Réponse envoyée, dans son espace et par e-mail." : "Réponse affichée dans son espace. L'e-mail, lui, n'est pas parti." };
}

export async function setStatus(id: string, status: "open" | "closed"): Promise<Result> {
  await requireAdmin("messages");
  if (!(await getHelp(id))) return { ok: false, message: "Cette demande n'existe plus." };
  await setHelpStatus(id, status === "open" ? "open" : "closed");
  refresh();
  return { ok: true };
}

/* ——— Annonces ——— */

export async function announce(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("announce");
  const parsed = parseForm(announcementSchema, formData);
  if ("state" in parsed) return parsed.state;
  const { text, tone, audience, endsAt } = parsed.data;
  const id = await createAnnouncement({ text, tone, audience, startsAt: Date.now(), endsAt: endsAt === null ? null : endsAt + 86_399_999 });
  await trace(admin, { action: "Annonce publiée", targetId: id, details: text });
  updateTag(ANNOUNCEMENTS_TAG);
  refresh();
  return { ok: true, message: "L'annonce est affichée dans les tableaux de bord." };
}

export async function stopAnnouncement(id: string): Promise<Result> {
  const admin = await requireAdmin("announce");
  await endAnnouncement(id);
  await trace(admin, { action: "Annonce retirée", targetId: id, details: "" });
  updateTag(ANNOUNCEMENTS_TAG);
  refresh();
  return { ok: true };
}

/** Brevo donne 300 e-mails par jour, codes d'inscription compris : une annonce n'en prend pas plus de 150. */
const MAX_MAILS = 150;

async function mailAll(announcement: Announcement): Promise<void> {
  const [establishments, catalog] = await Promise.all([listAllEstablishments(1000), getCatalog()]);
  const concerned = establishments.filter(
    (one) => !one.test && !one.deletedAt && one.subscription && isFor(announcement, panelState(one, catalog)),
  );
  const owners = [...new Set(concerned.map((one) => one.ownerId))].slice(0, MAX_MAILS);
  let sent = 0;
  for (const ownerId of owners) {
    const user = await getUser(ownerId);
    if (!user?.email || user.blocked) continue;
    const ok = await trySendEmail({
      to: user.email,
      subject: announcement.text.slice(0, 90),
      title: announcement.tone === "warning" ? "Une information importante." : `Des nouvelles de ${site.name}.`,
      intro: announcement.text,
      action: { label: "Ouvrir mon espace", url: `${site.url}/app` },
      outro: "Ce message s'affiche aussi dans votre tableau de bord.",
      footnote: `Vous recevez ce message parce que vous gérez un établissement sur ${site.name}.`,
    });
    if (ok) sent += 1;
  }
  await markAnnouncementMailed(announcement.id, sent);
}

/** L'annonce part aussi par e-mail, une seule fois, aux propriétaires qu'elle concerne. */
export async function mailAnnouncement(id: string): Promise<Result> {
  const admin = await requireAdmin("announce");
  const announcement = (await listAnnouncements()).find((entry) => entry.id === id);
  if (!announcement) return { ok: false, message: "Cette annonce n'existe plus." };
  if (announcement.mailed !== undefined) return { ok: false, message: "Elle est déjà partie par e-mail." };
  await markAnnouncementMailed(id, 0);
  await trace(admin, { action: "Annonce envoyée par e-mail", targetId: id, details: announcement.text });
  after(() => mailAll(announcement));
  refresh();
  return { ok: true, message: "Les e-mails partent. Rechargez la page dans une minute pour voir combien." };
}
