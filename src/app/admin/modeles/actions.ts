"use server";

import { refresh, updateTag } from "next/cache";
import { isTemplateId, TEMPLATE_IDS, TEMPLATES } from "@/config/templates";
import { trace } from "@/lib/admin/log";
import { requireAdmin } from "@/lib/auth/admin";
import { SETTINGS_TAG } from "@/lib/db/core";
import { loadRawSettings, saveSettings } from "@/lib/db/settings";
import { readSettings } from "@/lib/settings/types";

/** Propose ou retire un modèle du choix des gérants. Les pages qui l'utilisent déjà le gardent. */
export async function setTemplateHidden(id: string, hidden: boolean): Promise<{ ok: boolean; message?: string }> {
  const admin = await requireAdmin("templates");
  if (!isTemplateId(id)) return { ok: false, message: "Modèle inconnu." };
  const { hiddenTemplates } = readSettings(await loadRawSettings());
  const others = hiddenTemplates.filter((entry) => entry !== id);
  const next = hidden ? [...others, id] : others;
  if (next.length >= TEMPLATE_IDS.length) return { ok: false, message: "Il faut en garder au moins un." };
  await saveSettings({ hiddenTemplates: next });
  await trace(admin, { action: hidden ? "Modèle retiré du choix" : "Modèle remis au choix", targetId: id, details: TEMPLATES[id].name });
  updateTag(SETTINGS_TAG);
  refresh();
  return { ok: true };
}
