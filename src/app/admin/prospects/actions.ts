"use server";

import { refresh, updateTag } from "next/cache";
import { trace } from "@/lib/admin/log";
import { readProspectLines } from "@/lib/admin/prospect-lines";
import { requireAdmin } from "@/lib/auth/admin";
import { SETTINGS_TAG } from "@/lib/db/core";
import { addProspects, deleteProspect, getProspect, updateProspect } from "@/lib/db/crm";
import { saveSettings } from "@/lib/db/settings";
import { parseForm, prospectFollowUpSchema, prospectImportSchema, prospectMessageSchema, prospectSchema, type FormState } from "@/lib/validation/forms";

/* Les restaurants démarchés : les ajouter, les suivre, les relancer. */

interface Result {
  ok: boolean;
  message?: string;
}

const MAX_IMPORT = 500;

export async function addProspect(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("prospects");
  const parsed = parseForm(prospectSchema, formData);
  if ("state" in parsed) return parsed.state;
  const added = await addProspects([parsed.data]);
  refresh();
  return added === 1 ? { ok: true, message: `${parsed.data.name} est dans la liste.` } : { errors: { phone: "Ce numéro est déjà dans la liste." }, values: { name: parsed.data.name } };
}

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;

/** Une liste collée d'un coup, une ligne par restaurant. */
export async function importProspects(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("prospects");
  const parsed = parseForm(prospectImportSchema, formData);
  if ("state" in parsed) return parsed.state;
  const { list, unreadable } = readProspectLines(parsed.data.lines);
  if (list.length === 0) return { message: "Aucune ligne n'a pu être lue." };
  if (list.length > MAX_IMPORT) return { message: `${MAX_IMPORT} lignes au plus à la fois.` };
  const added = await addProspects(list);
  await trace(admin, { action: "Prospects ajoutés", targetId: "prospects", details: plural(added, "restaurant") });
  refresh();
  const ignored = list.length - added;
  const parts = [plural(added, "ajouté"), ignored > 0 ? `${ignored} déjà dans la liste` : "", unreadable > 0 ? plural(unreadable, "ligne") + " illisible" + (unreadable > 1 ? "s" : "") : ""];
  return { ok: true, message: `${parts.filter(Boolean).join(", ")}.` };
}

export async function followUp(id: string, _previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("prospects");
  const parsed = parseForm(prospectFollowUpSchema, formData);
  if ("state" in parsed) return parsed.state;
  const prospect = await getProspect(id);
  if (!prospect) return { message: "Ce prospect n'existe plus." };
  const contacted = parsed.data.status !== "new" && prospect.status === "new";
  await updateProspect(id, { ...parsed.data, ...(contacted ? { lastContactAt: Date.now() } : {}) });
  refresh();
  return { ok: true, message: "Enregistré." };
}

const FOLLOW_UP_DAYS = 3;

/** Le message WhatsApp vient d'être ouvert : le prospect est « contacté », à relancer dans trois jours. */
export async function markContacted(id: string): Promise<Result> {
  await requireAdmin("prospects");
  const prospect = await getProspect(id);
  if (!prospect) return { ok: false, message: "Ce prospect n'existe plus." };
  const now = Date.now();
  await updateProspect(id, {
    status: prospect.status === "new" ? "contacted" : prospect.status,
    lastContactAt: now,
    nextAt: now + FOLLOW_UP_DAYS * 24 * 60 * 60 * 1000,
  });
  refresh();
  return { ok: true };
}

export async function removeProspect(id: string): Promise<Result> {
  await requireAdmin("prospects");
  await deleteProspect(id);
  refresh();
  return { ok: true };
}

export async function saveProspectMessage(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("prospects");
  const parsed = parseForm(prospectMessageSchema, formData);
  if ("state" in parsed) return parsed.state;
  await saveSettings({ prospectMessage: parsed.data.prospectMessage });
  await trace(admin, { action: "Message aux prospects modifié", targetId: "prospects", details: "" });
  updateTag(SETTINGS_TAG);
  refresh();
  return { ok: true, message: "Le message est enregistré." };
}
