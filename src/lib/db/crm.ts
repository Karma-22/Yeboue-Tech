import "server-only";

import { assertWritable, db, isDocId, many, one } from "./core";
import type { HelpRequest, Prospect, ProspectStatus } from "./types";

/* Les restaurants démarchés, et les demandes d'aide des gérants. */

const prospects = () => db().collection("prospects");
const help = () => db().collection("helpRequests");

type ProspectData = Omit<Prospect, "id">;
type HelpData = Omit<HelpRequest, "id">;
export type NewProspect = Pick<Prospect, "name" | "contact" | "district" | "phone" | "note">;

const fresh = (input: NewProspect, now: number): ProspectData => ({
  ...input,
  status: "new",
  nextAt: null,
  lastContactAt: null,
  createdAt: now,
  updatedAt: now,
});

export async function listProspects(limit = 1000): Promise<Prospect[]> {
  return many<ProspectData>(await prospects().orderBy("createdAt", "desc").limit(limit).get());
}

export async function getProspect(id: string): Promise<Prospect | null> {
  return isDocId(id) ? one<ProspectData>(await prospects().doc(id).get()) : null;
}

/** Ajoute ces prospects. Ceux dont le numéro est déjà connu sont laissés de côté ; rend combien sont entrés. */
export async function addProspects(list: NewProspect[]): Promise<number> {
  await assertWritable();
  const known = new Set((await prospects().select("phone").get()).docs.map((doc) => doc.get("phone") as string).filter(Boolean));
  const now = Date.now();
  const seen: string[] = [];
  const entering = list.filter(({ phone }) => {
    if (!phone) return true;
    if (known.has(phone) || seen.includes(phone)) return false;
    seen.push(phone);
    return true;
  });
  for (let start = 0; start < entering.length; start += 400) {
    const batch = db().batch();
    // Une milliseconde d'écart : la liste garde l'ordre dans lequel elle a été collée.
    entering.slice(start, start + 400).forEach((input, index) => batch.create(prospects().doc(), fresh(input, now - start - index)));
    await batch.commit();
  }
  return entering.length;
}

export async function updateProspect(id: string, patch: Partial<Omit<ProspectData, "createdAt">>): Promise<void> {
  await assertWritable();
  if (isDocId(id)) await prospects().doc(id).update({ ...patch, updatedAt: Date.now() });
}

export async function deleteProspect(id: string): Promise<void> {
  await assertWritable();
  if (isDocId(id)) await prospects().doc(id).delete();
}

export const PROSPECT_LABELS: Record<ProspectStatus, string> = {
  new: "À contacter",
  contacted: "Contacté",
  interested: "A dit oui",
  meeting: "Rendez-vous",
  won: "Inscrit",
  lost: "Non",
};

/* ——— Demandes d'aide ——— */

const MAX_OPEN = 5;

/** Rend `null` si cet établissement a déjà trop de demandes sans réponse. */
export async function createHelp(input: Omit<HelpData, "createdAt" | "status" | "answer" | "answeredAt">): Promise<HelpRequest | null> {
  await assertWritable();
  const open = await help().where("establishmentId", "==", input.establishmentId).where("status", "==", "open").count().get();
  if (open.data().count >= MAX_OPEN) return null;
  const data: HelpData = { ...input, status: "open", answer: "", answeredAt: null, createdAt: Date.now() };
  return { ...data, id: (await help().add(data)).id };
}

export async function getHelp(id: string): Promise<HelpRequest | null> {
  return isDocId(id) ? one<HelpData>(await help().doc(id).get()) : null;
}

export async function listHelp(limit = 200): Promise<HelpRequest[]> {
  return many<HelpData>(await help().orderBy("createdAt", "desc").limit(limit).get());
}

export async function listOpenHelp(): Promise<HelpRequest[]> {
  return many<HelpData>(await help().where("status", "==", "open").limit(100).get()).sort((a, b) => a.createdAt - b.createdAt);
}

export async function listHelpOf(establishmentId: string): Promise<HelpRequest[]> {
  return many<HelpData>(await help().where("establishmentId", "==", establishmentId).get()).sort((a, b) => b.createdAt - a.createdAt);
}

export async function answerHelp(id: string, answer: string): Promise<void> {
  await assertWritable();
  if (isDocId(id)) await help().doc(id).update({ answer, status: "answered", answeredAt: Date.now() });
}

export async function setHelpStatus(id: string, status: HelpRequest["status"]): Promise<void> {
  await assertWritable();
  if (isDocId(id)) await help().doc(id).update({ status });
}
