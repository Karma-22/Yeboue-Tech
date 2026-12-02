"use server";

import { refresh, updateTag } from "next/cache";
import { differences } from "@/lib/admin/differences";
import { trace } from "@/lib/admin/log";
import { requireAdmin, type Admin } from "@/lib/auth/admin";
import { pageTag, SETTINGS_TAG } from "@/lib/db/core";
import { moveEarlyTrials } from "@/lib/db/establishments";
import { loadRawSettings, newInviteCode, saveSettings } from "@/lib/db/settings";
import { readSettings, type SiteSettings } from "@/lib/settings/types";
import { formatDate } from "@/lib/utils/format";
import { contactSchema, maintenanceSchema, noticeSchema, openingSchema, parseForm, pricesSchema, type FormState } from "@/lib/validation/forms";

/* Les réglages du site (ARCHITECTURE.md §7 bis). Le journal garde l'ancienne valeur et la nouvelle. */

const DAY = 24 * 60 * 60 * 1000;

async function current(): Promise<SiteSettings> {
  return readSettings(await loadRawSettings());
}

async function save(admin: Admin, what: string, patch: Partial<SiteSettings>): Promise<void> {
  const before = await current();
  await saveSettings(patch);
  await trace(admin, { action: what, targetId: "reglages", details: "", ...differences(before, { ...before, ...patch }) });
  updateTag(SETTINGS_TAG);
  refresh();
}

/** La date d'ouverture, et qui peut s'inscrire. Les essais des inscrits en avance suivent la date. */
export async function saveOpening(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("settings");
  const parsed = parseForm(openingSchema, formData);
  if ("state" in parsed) return parsed.state;
  const { openingAt, signups } = parsed.data;
  const before = await current();
  await save(admin, "Ouverture du site", { openingAt, signups, inviteCode: before.inviteCode || newInviteCode() });

  let moved = 0;
  if (openingAt !== before.openingAt) {
    // Date avancée ou retirée : les essais en attente commencent à la nouvelle date, ou aujourd'hui.
    const slugs = await moveEarlyTrials(Math.max(Date.now(), openingAt ?? 0) + before.trialDays * DAY);
    slugs.forEach((slug) => updateTag(pageTag(slug)));
    moved = slugs.length;
  }
  const when = openingAt === null ? "Pas de date d'ouverture : les essais commencent tout de suite." : `Ouverture le ${formatDate(openingAt)}.`;
  return { ok: true, message: moved > 0 ? `${when} Essais déplacés : ${moved}.` : when };
}

export async function renewInviteLink(): Promise<{ ok: boolean; message?: string }> {
  const admin = await requireAdmin("settings");
  await saveSettings({ inviteCode: newInviteCode() });
  await trace(admin, { action: "Lien d'invitation refait", targetId: "reglages", details: "" });
  updateTag(SETTINGS_TAG);
  refresh();
  return { ok: true };
}

export async function saveNotice(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("settings");
  const parsed = parseForm(noticeSchema, formData);
  if ("state" in parsed) return parsed.state;
  await save(admin, "Alertes au fondateur", parsed.data);
  return { ok: true, message: parsed.data.notify ? "Vous serez prévenu." : "Vous ne serez plus prévenu." };
}

export async function savePrices(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("settings");
  const parsed = parseForm(pricesSchema, formData);
  if ("state" in parsed) return parsed.state;
  const { menu, menu_orders, menuSeats, ordersSeats, trialDays, graceDays, limitedDays, m3, m6, m12 } = parsed.data;
  await save(admin, "Prix et délais", {
    prices: { menu, menu_orders },
    seats: { menu: menuSeats, menu_orders: ordersSeats },
    trialDays,
    graceDays,
    limitedDays,
    discounts: { m3, m6, m12 },
  });
  return { ok: true, message: "Enregistré. Le site vitrine et les tableaux de bord affichent les nouveaux prix." };
}

export async function saveContact(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("settings");
  const parsed = parseForm(contactSchema, formData);
  if ("state" in parsed) return parsed.state;
  const { whatsapp, wave, orange, mtn, moov, facebook, instagram, tiktok } = parsed.data;
  await save(admin, "Numéros et réseaux", { whatsapp, payTo: { wave, orange, mtn, moov }, social: { facebook, instagram, tiktok } });
  return { ok: true, message: "Enregistré." };
}

export async function saveMaintenance(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("settings");
  const parsed = parseForm(maintenanceSchema, formData);
  if ("state" in parsed) return parsed.state;
  await save(admin, "Mode en travaux", parsed.data);
  return { ok: true, message: parsed.data.maintenance ? "Les modifications sont suspendues. Les cartes et les commandes continuent." : "Le site est ouvert normalement." };
}
