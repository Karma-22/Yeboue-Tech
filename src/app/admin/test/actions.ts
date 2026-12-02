"use server";

import { randomUUID } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { PLAN_IDS, type PlanId } from "@/config/plans";
import { site } from "@/config/site";
import { isTemplateId, TEMPLATES } from "@/config/templates";
import { trace } from "@/lib/admin/log";
import { requireAdmin } from "@/lib/auth/admin";
import { startTrial } from "@/lib/billing/subscription";
import { TEST_STATES, testSubscription, type TestState } from "@/lib/billing/test-states";
import { pageTag } from "@/lib/db/core";
import { createEstablishment, getEstablishment, listAllEstablishments, SlugTakenError, updateEstablishment } from "@/lib/db/establishments";
import { getMenu, seedMenu } from "@/lib/db/menu";
import { purgeEstablishment, PurgeRefusedError, resetTest, setTestSubscription } from "@/lib/db/purge";
import { createZone, getFloor } from "@/lib/db/tables";
import { joinTab, sendTab, type Seat } from "@/lib/db/tabs";
import type { Establishment, Item } from "@/lib/db/types";
import { getUser } from "@/lib/db/users";
import { ME, SHARED, type TabChange } from "@/lib/orders/tab";
import { notifyStaff } from "@/lib/push/notify";
import { getCatalog } from "@/lib/settings/load";
import { slugify } from "@/lib/utils/slug";
import { parseForm, testSchema, type FormState } from "@/lib/validation/forms";
import { sampleData, SAMPLES } from "@/templates/sample";

/*
 * Le mode test (REPONSES.md O.3) : de vrais restaurants, sur le vrai site et la
 * vraie base, marqués « test ». Rien ici ne touche un restaurant qui ne l'est pas.
 */

const MAX_TESTS = 10;
const NOT_TEST = "Ce n'est pas un restaurant de test.";

interface Result {
  ok: boolean;
  message?: string;
}

async function testOf(id: string): Promise<Establishment | null> {
  const establishment = await getEstablishment(id);
  return establishment?.test ? establishment : null;
}

function publish(establishment: Pick<Establishment, "slug">) {
  updateTag(pageTag(establishment.slug));
  refresh();
}

/** Un restaurant complet en une touche : sa carte d'exemple avec photos, ses zones, ses tables et leurs QR Codes. */
export async function createTest(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("test");
  const parsed = parseForm(testSchema, formData);
  if ("state" in parsed) return parsed.state;
  const { name, type, template, plan, room, terrace } = parsed.data;
  const owner = await getUser(admin.session.userId);
  if (!owner) return { message: "Votre fiche de compte est introuvable. Déconnectez-vous, puis reconnectez-vous." };
  const existing = (await listAllEstablishments(1000)).filter((establishment) => establishment.test);
  if (existing.length >= MAX_TESTS) return { message: `${MAX_TESTS} restaurants de test au plus. Effacez-en un d'abord.` };

  const sample = SAMPLES[type];
  const data = sampleData(type);
  const base = { name, type, district: sample.district, whatsapp: owner.phone || site.contact.whatsapp, owner, test: true };
  let created: Establishment | null = null;
  // « essai- » devant l'adresse : elle ne prend jamais celle d'un vrai client.
  for (let attempt = 0; attempt < 5 && !created; attempt += 1) {
    const slug = slugify(`${/^essai/i.test(name) ? "" : "essai "}${name} ${attempt === 0 ? "" : randomUUID().slice(0, 4)}`).slice(0, 40).replace(/-+$/, "");
    try {
      created = await createEstablishment({ ...base, slug });
    } catch (error) {
      if (!(error instanceof SlugTakenError)) throw error;
    }
  }
  if (!created) return { errors: { name: "Choisissez un autre nom." } };

  await updateEstablishment(created.id, {
    description: sample.description,
    address: sample.address,
    hours: sample.hours,
    coverUrl: data.coverUrl,
    template,
    accentColor: TEMPLATES[template].accent,
    published: true,
    setupStep: null,
    subscription: startTrial(plan, Date.now()),
  });
  await seedMenu(
    created.id,
    data.categories.map((category) => ({
      category: category.name,
      items: category.items.map(({ name: item, description, price, note, photo, available }) => ({ name: item, description, price, note, photo, available })),
    })),
  );
  const unit = type === "hotel" ? "Chambre" : type === "residence" ? "Appartement" : "Table";
  if (room > 0) await createZone(created.id, type === "hotel" ? "Étage 1" : "Salle", room, unit);
  if (terrace > 0) await createZone(created.id, type === "hotel" ? "Étage 2" : "Terrasse", terrace, unit);
  await trace(admin, { action: "Restaurant de test créé", targetId: created.id, details: name });
  updateTag(pageTag(created.slug));
  redirect(`/admin/test/${created.id}`);
}

/** Passe d'un modèle à l'autre en une touche. Les couleurs libres sont remises à celles du modèle. */
export async function setTestTemplate(id: string, template: string): Promise<Result> {
  await requireAdmin("test");
  const establishment = await testOf(id);
  if (!establishment || !isTemplateId(template)) return { ok: false, message: NOT_TEST };
  await updateEstablishment(id, { template, accentColor: TEMPLATES[template].accent, theme: null });
  publish(establishment);
  return { ok: true };
}

/** Avance ou recule dans la vie de l'abonnement : essai, échéance, coupure, page hors ligne. */
export async function setTestState(id: string, state: TestState, plan: PlanId): Promise<Result> {
  await requireAdmin("test");
  if (!TEST_STATES.some((entry) => entry.id === state) || !PLAN_IDS.includes(plan)) return { ok: false, message: "État inconnu." };
  try {
    publish(await setTestSubscription(id, testSubscription(state, plan, Date.now(), await getCatalog())));
    return { ok: true };
  } catch (error) {
    if (error instanceof PurgeRefusedError) return { ok: false, message: error.message };
    throw error;
  }
}

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/** Ce qu'une table invente de commander : un à trois plats pour elle, et parfois un plat à partager. */
function invent(items: Item[]): TabChange[] {
  const chosen = new Map<string, number>();
  for (let count = 1 + Math.floor(Math.random() * 3); count > 0; count -= 1) {
    const item = pick(items);
    chosen.set(item.id, (chosen.get(item.id) ?? 0) + 1);
  }
  const changes: TabChange[] = [...chosen].map(([itemId, quantity]) => ({ kind: "line", who: ME, itemId, quantity }));
  if (Math.random() < 0.3) changes.push({ kind: "line", who: SHARED, itemId: pick(items).id, quantity: 1 });
  if (Math.random() < 0.25) changes.push({ kind: "note", text: pick(["Sans piment, s'il vous plaît.", "Bien cuit.", "Avec beaucoup de glaçons."]) });
  return changes;
}

/**
 * Des clients inventés passent de vraies commandes, par le même chemin qu'un
 * téléphone : l'écran du restaurant sonne, les notifications partent.
 */
export async function sendTestOrders(id: string, count: number): Promise<Result> {
  await requireAdmin("test");
  const establishment = await testOf(id);
  if (!establishment) return { ok: false, message: NOT_TEST };
  if (![1, 5, 20].includes(count)) return { ok: false, message: "1, 5 ou 20 tables." };
  const [menu, floor] = await Promise.all([getMenu(id), getFloor(id)]);
  const items = menu.items.filter((item) => item.available && item.price !== null);
  // Les tables libres d'abord : on ne s'assoit pas chez quelqu'un.
  const tables = [...floor.tables].sort((a, b) => (a.openTabs?.length ?? 0) - (b.openTabs?.length ?? 0)).slice(0, count);
  if (items.length === 0 || tables.length === 0) return { ok: false, message: "Il faut au moins une table et un plat avec un prix." };

  let sent = 0;
  for (const table of tables) {
    const seat: Seat = { establishmentId: id, tableId: table.id, tableLabel: table.label };
    const device = `essai-${randomUUID().slice(0, 12)}`;
    const joined = await joinTab(seat, device, "new");
    if (joined.kind !== "in") continue;
    const result = await sendTab(seat, joined.tab.id, device, 1, randomUUID(), invent(items), items);
    if (!result.ok) continue;
    sent += 1;
    after(() => notifyStaff(result.order, "new"));
  }
  refresh();
  return sent > 0
    ? { ok: true, message: `${sent} table${sent > 1 ? "s" : ""} ${sent > 1 ? "ont" : "a"} commandé.${sent < count ? " Il n'y a pas plus de tables." : ""}` }
    : { ok: false, message: "Aucune commande n'est partie." };
}

/** Plus de commandes, d'additions, d'avis ni de chiffres. La carte et les tables restent. */
export async function resetTestRestaurant(id: string): Promise<Result> {
  const admin = await requireAdmin("test");
  const establishment = await testOf(id);
  if (!establishment) return { ok: false, message: NOT_TEST };
  await resetTest(id);
  await trace(admin, { action: "Restaurant de test remis à zéro", targetId: id, details: establishment.name });
  publish(establishment);
  return { ok: true, message: "Remis à zéro." };
}

export async function addTestTables(id: string, count: number): Promise<Result> {
  await requireAdmin("test");
  const establishment = await testOf(id);
  if (!establishment) return { ok: false, message: NOT_TEST };
  if (!Number.isInteger(count) || count < 1 || count > 20) return { ok: false, message: "De 1 à 20 tables." };
  const { tables, zones } = await getFloor(id);
  if (tables.length + count > 120) return { ok: false, message: "120 tables au plus." };
  await createZone(id, `Zone ${zones.length + 1}`, count, establishment.type === "hotel" ? "Chambre" : "Table");
  publish(establishment);
  return { ok: true };
}

export async function deleteTest(id: string): Promise<Result> {
  const admin = await requireAdmin("test");
  const establishment = await testOf(id);
  if (!establishment) return { ok: false, message: NOT_TEST };
  await purgeEstablishment(id);
  updateTag(pageTag(establishment.slug));
  await trace(admin, { action: "Restaurant de test effacé", targetId: id, details: establishment.name });
  redirect("/admin/test");
}
