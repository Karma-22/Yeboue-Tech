import "server-only";

import { randomBytes } from "node:crypto";
import type { SiteSettings } from "@/lib/settings/types";
import { assertWritable, db, many } from "./core";
import type { Announcement } from "./types";

/* Les réglages du site, et les annonces affichées dans les tableaux de bord. */

const settings = () => db().collection("settings").doc("site");
const announcements = () => db().collection("announcements");

export async function loadRawSettings(): Promise<unknown> {
  return (await settings().get()).data() ?? null;
}

export async function saveSettings(patch: Partial<SiteSettings>): Promise<void> {
  await assertWritable();
  await settings().set({ ...patch }, { merge: true });
}

/** Le morceau d'adresse du lien d'invitation : il ne se devine pas. */
export const newInviteCode = () => randomBytes(9).toString("base64url").replace(/[-_]/g, "x");

export async function listAnnouncements(limit = 50): Promise<Announcement[]> {
  return many<Omit<Announcement, "id">>(await announcements().orderBy("createdAt", "desc").limit(limit).get());
}

export async function createAnnouncement(input: Omit<Announcement, "id" | "createdAt">): Promise<string> {
  await assertWritable();
  return (await announcements().add({ ...input, createdAt: Date.now() })).id;
}

/** Retirée, une annonce disparaît des écrans ; elle reste dans la liste, pour mémoire. */
export async function endAnnouncement(id: string): Promise<void> {
  await assertWritable();
  await announcements().doc(id).update({ endsAt: Date.now() });
}

export async function markAnnouncementMailed(id: string, count: number): Promise<void> {
  await assertWritable();
  await announcements().doc(id).update({ mailed: count });
}
