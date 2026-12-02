import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { extendPeriod, startTrial, subscriptionState } from "@/lib/billing/subscription";
import { testSubscription } from "@/lib/billing/test-states";
import { adminDb } from "@/lib/firebase/admin";
import { runAlarm } from "@/lib/security/alarm";
import { WATCHED } from "@/lib/security/watch";
import { createClaim, createPromo, getClaim, getPaymentById, getPromo, payEstablishment, refuseClaim, voidPayment } from "./billing";
import { forgetLockState, LOCK_PATH } from "./core";
import { addProspects, createHelp, listHelpOf, listProspects } from "./crm";
import {
  createEstablishment,
  getEstablishment,
  getEstablishmentBySlug,
  getMember,
  listEstablishmentsOf,
  moveEarlyTrials,
  renameSlug,
  setSubscription,
  setTrashed,
  SlugTakenError,
  transferOwnership,
} from "./establishments";
import { seedMenu } from "./menu";
import { recordScan } from "./orders";
import { activityOf, clearErrors, getAdminFile, keepDays, listErrors, platformDays, recordError, saveAdminFile } from "./platform";
import { PurgeRefusedError, purgeEstablishment, purgeUser, resetTest, setTestSubscription, TRASH_DAYS } from "./purge";
import { getLock } from "./system";
import { createZone, getFloor } from "./tables";
import { joinTab, sendTab } from "./tabs";
import type { Subscription, UserProfile } from "./types";
import { createUser, findUserByEmail, getUser } from "./users";

/* L'administration, essayée sur les émulateurs : l'argent, la corbeille, l'effacement, le transfert. */

const DAY = 24 * 60 * 60 * 1000;
const run = Date.now().toString(36);
let rank = 0;
const made = { users: [] as string[], places: [] as string[] };
const unique = (word: string) => `${word}-${run}-${(rank += 1)}`;

async function user(): Promise<UserProfile> {
  const id = unique("u");
  const profile: UserProfile = { id, firstName: "Awa", lastName: "Koné", email: `${id}@demo.test`, phone: "2250700000000", establishmentIds: [], createdAt: Date.now() };
  await createUser(profile);
  made.users.push(id);
  return profile;
}

async function place(options: { test?: boolean; owner?: UserProfile; subscription?: Subscription } = {}) {
  const owner = options.owner ?? (await user());
  const slug = unique("lieu");
  const created = await createEstablishment({ name: slug, slug, type: "restaurant", district: "Cocody", whatsapp: "2250700000000", owner, test: options.test });
  made.places.push(created.id);
  if (options.subscription) await setSubscription(created.id, options.subscription);
  return { ...created, owner };
}

async function clearAlarm() {
  const system = adminDb().collection(LOCK_PATH.collection);
  await Promise.all([system.doc(LOCK_PATH.doc).delete(), system.doc("watch").delete()]);
  forgetLockState();
}

beforeAll(clearAlarm);

/** Les essais ne laissent rien derrière eux : la base locale sert aussi à essayer le site à la main. */
afterAll(async () => {
  await clearAlarm();
  const db = adminDb();
  const places = new Set(made.places);
  for (const id of made.places) {
    await db.recursiveDelete(db.collection("establishments").doc(id));
    await db.collection("adminFiles").doc(id).delete();
  }
  for (const id of made.users) await db.collection("users").doc(id).delete();
  const leftovers = async (name: string, mine: (data: Record<string, unknown>) => boolean) => {
    for (const doc of (await db.collection(name).get()).docs) if (mine(doc.data())) await doc.ref.delete();
  };
  for (const name of ["slugs", "payments", "paymentClaims", "helpRequests"]) await leftovers(name, (data) => places.has(String(data.establishmentId)));
  await leftovers("prospects", (data) => String(data.name).includes(run));
  for (const doc of (await db.collection("promos").get()).docs) if (doc.id.includes(run.toUpperCase())) await doc.ref.delete();
});

const pay = (establishmentId: string, months: number, claimId?: string) =>
  payEstablishment(
    { establishmentId, establishmentName: "x", amount: 10_000, plan: "menu", months, method: "wave", reference: "r", recordedBy: "admin" },
    (current) => extendPeriod(current ?? startTrial("menu", Date.now()), "menu", months, Date.now()),
    claimId,
  );

describe("l'argent", () => {
  it("un paiement prolonge l'abonnement et porte un numéro de reçu qui se suit", async () => {
    const { id } = await place({ subscription: startTrial("menu", Date.now()) });
    const first = await pay(id, 1);
    const second = await pay(id, 3);
    expect(first?.number).toMatch(/^YT-\d{4}-\d{4,}$/);
    expect(Number(second!.number!.split("-")[2])).toBe(Number(first!.number!.split("-")[2]) + 1);
    const after = (await getEstablishment(id))!.subscription!;
    expect(after.periodEndsAt).toBe(second!.until);
    // Quatre mois en tout : deux paiements s'ajoutent, ils ne se remplacent pas.
    expect(after.periodEndsAt! - first!.until!).toBeGreaterThan(80 * DAY);
  });

  it("deux paiements au même instant s'ajoutent, avec deux numéros différents", async () => {
    const { id } = await place({ subscription: startTrial("menu", Date.now()) });
    const both = await Promise.all([pay(id, 1), pay(id, 1)]);
    expect(new Set(both.map((payment) => payment?.number)).size).toBe(2);
    const { periodEndsAt, trialEndsAt } = (await getEstablishment(id))!.subscription!;
    expect(periodEndsAt! - trialEndsAt).toBeGreaterThan(55 * DAY);
  });

  it("annuler un paiement remet l'abonnement où il était, et la ligne reste", async () => {
    const before = startTrial("menu", Date.now());
    const { id } = await place({ subscription: before });
    const payment = (await pay(id, 1))!;
    expect((await voidPayment(payment.id, "erreur"))?.restored).toBe(true);
    expect((await getEstablishment(id))!.subscription).toEqual(before);
    expect((await getPaymentById(payment.id))?.voidReason).toBe("erreur");
    expect(await voidPayment(payment.id, "encore")).toBeNull();
  });

  it("si l'abonnement a bougé depuis, l'annulation ne l'abîme pas", async () => {
    const { id } = await place({ subscription: startTrial("menu", Date.now()) });
    const first = (await pay(id, 1))!;
    await pay(id, 1);
    const now = (await getEstablishment(id))!.subscription;
    expect((await voidPayment(first.id, "erreur"))?.restored).toBe(false);
    expect((await getEstablishment(id))!.subscription).toEqual(now);
  });

  it("un paiement annoncé ne se confirme qu'une fois, même à deux", async () => {
    const { id, owner } = await place({ subscription: startTrial("menu", Date.now()) });
    const claim = (await createClaim({ establishmentId: id, establishmentName: "x", userId: owner.id, plan: "menu", months: 1, amount: 10_000, method: "wave", reference: "r", promo: "" }))!;
    const both = await Promise.all([pay(id, 1, claim.id), pay(id, 1, claim.id)]);
    expect(both.filter(Boolean)).toHaveLength(1);
    expect((await getClaim(claim.id))?.status).toBe("accepted");
    expect(await refuseClaim(claim.id, "trop tard")).toBe(false);
  });

  it("un gérant n'annonce pas plus de trois paiements à la fois", async () => {
    const { id, owner } = await place();
    const claim = () => createClaim({ establishmentId: id, establishmentName: "x", userId: owner.id, plan: "menu", months: 1, amount: 1, method: "cash", reference: "r", promo: "" });
    for (let index = 0; index < 3; index += 1) expect(await claim()).not.toBeNull();
    expect(await claim()).toBeNull();
  });

  it("un code promo se compte à chaque paiement, et ne se crée pas deux fois", async () => {
    const code = unique("p").replace(/[^a-z0-9]/gi, "").toUpperCase();
    const input = { percent: 20, note: "", maxUses: 2, endsAt: null };
    expect(await createPromo(code, input)).toBe(true);
    expect(await createPromo(code, input)).toBe(false);
    const { id } = await place({ subscription: startTrial("menu", Date.now()) });
    await payEstablishment({ establishmentId: id, establishmentName: "x", amount: 8000, plan: "menu", months: 1, method: "wave", reference: "", recordedBy: "a", promo: code }, (current) => current!);
    expect(await getPromo(code.toLowerCase())).toMatchObject({ uses: 1, percent: 20, active: true });
  });
});

describe("la corbeille et l'effacement", () => {
  it("un vrai client ne s'efface pas : ni tout de suite, ni au bout de 29 jours", async () => {
    const { id } = await place();
    await expect(purgeEstablishment(id)).rejects.toBeInstanceOf(PurgeRefusedError);
    await setTrashed(id, true);
    await expect(purgeEstablishment(id)).rejects.toBeInstanceOf(PurgeRefusedError);
    await adminDb().collection("establishments").doc(id).update({ deletedAt: Date.now() - (TRASH_DAYS - 1) * DAY });
    await expect(purgeEstablishment(id)).rejects.toBeInstanceOf(PurgeRefusedError);
    expect(await getEstablishment(id)).not.toBeNull();
  });

  it("à la corbeille, il disparaît de la liste du gérant ; sorti, il revient", async () => {
    const { id, owner } = await place();
    const fresh = () => getUser(owner.id).then((profile) => listEstablishmentsOf(profile!));
    expect(await fresh()).toHaveLength(1);
    await setTrashed(id, true);
    expect(await fresh()).toHaveLength(0);
    await setTrashed(id, false);
    expect(await fresh()).toHaveLength(1);
  });

  it("après 30 jours, tout s'efface : contenu, adresse, équipe ; sans déclencher l'alarme", async () => {
    const { id, slug, owner } = await place();
    await createZone(id, "Salle", 3, "Table");
    await seedMenu(id, [{ category: "Plats", items: [{ name: "Alloco", description: "", price: 1000 }] }]);
    await recordScan(id);
    await adminDb().collection("establishments").doc(id).update({ deletedAt: Date.now() - (TRASH_DAYS + 1) * DAY });

    expect((await runAlarm(WATCHED)).outcome).toBe("premier-comptage");
    await purgeEstablishment(id);
    expect(await getEstablishment(id)).toBeNull();
    expect(await getEstablishmentBySlug(slug)).toBeNull();
    expect((await getFloor(id)).tables).toHaveLength(0);
    expect((await getUser(owner.id))?.establishmentIds).toEqual([]);
    expect((await runAlarm(WATCHED)).outcome).toBe("ok");
    expect(await getLock()).toBeNull();
    await clearAlarm();
  });

  it("une vraie disparition, elle, déclenche toujours l'alarme", async () => {
    const { id } = await place();
    await runAlarm(WATCHED);
    await adminDb().collection("establishments").doc(id).delete();
    expect((await runAlarm(WATCHED)).outcome).toBe("alarme");
    await clearAlarm();
  });

  it("un compte ne s'efface pas tant qu'il a un établissement", async () => {
    const { owner } = await place();
    await expect(purgeUser(owner.id)).rejects.toBeInstanceOf(PurgeRefusedError);
    const alone = await user();
    await purgeUser(alone.id);
    expect(await getUser(alone.id)).toBeNull();
  });
});

describe("le mode test", () => {
  it("se remet à zéro : les commandes partent, la carte et les tables restent", async () => {
    const { id } = await place({ test: true, subscription: startTrial("menu_orders", Date.now()) });
    await createZone(id, "Salle", 2, "Table");
    const [table] = (await getFloor(id)).tables;
    const item = { id: "i1", categoryId: "c", name: "Alloco", nameEn: "", description: "", descriptionEn: "", price: 1000, note: "", photo: null, available: true, position: 1 };
    const seat = { establishmentId: id, tableId: table.id, tableLabel: table.label };
    const joined = await joinTab(seat, "essai-1", "new");
    if (joined.kind !== "in") throw new Error("pas assis");
    const sent = await sendTab(seat, joined.tab.id, "essai-1", 1, randomUUID(), [{ kind: "line", who: "me", itemId: "i1", quantity: 2 }], [item]);
    expect(sent.ok).toBe(true);

    await resetTest(id);
    const orders = await adminDb().collection("establishments").doc(id).collection("orders").get();
    expect(orders.empty).toBe(true);
    const floor = await getFloor(id);
    expect(floor.tables).toHaveLength(2);
    expect(floor.tables[0].openTabs).toBeUndefined();
    // La table est de nouveau libre.
    expect((await joinTab(seat, "essai-2")).kind).toBe("in");
  });

  it("rien de tout cela ne marche sur un vrai client", async () => {
    const { id } = await place({ subscription: startTrial("menu", Date.now()) });
    await expect(resetTest(id)).rejects.toBeInstanceOf(PurgeRefusedError);
    const offline = testSubscription("offline", "menu", Date.now(), { trialDays: 14, graceDays: 5, limitedDays: 30 });
    await expect(setTestSubscription(id, offline)).rejects.toBeInstanceOf(PurgeRefusedError);
    expect(subscriptionState((await getEstablishment(id))!.subscription, Date.now())).toBe("trial");
  });

  it("s'efface tout de suite, paiements d'essai compris", async () => {
    const { id } = await place({ test: true, subscription: startTrial("menu", Date.now()) });
    const payment = (await pay(id, 1))!;
    await purgeEstablishment(id);
    expect(await getEstablishment(id)).toBeNull();
    expect(await getPaymentById(payment.id)).toBeNull();
  });
});

describe("changer d'adresse, changer de mains", () => {
  it("l'ancienne adresse mène toujours à l'établissement, et reste à lui", async () => {
    const { id, slug } = await place();
    const other = await place();
    const fresh = unique("neuf");
    await renameSlug(id, fresh);
    expect((await getEstablishmentBySlug(fresh))?.id).toBe(id);
    expect((await getEstablishmentBySlug(slug))?.slug).toBe(fresh);
    await expect(renameSlug(other.id, slug)).rejects.toBeInstanceOf(SlugTakenError);
    await expect(renameSlug(other.id, fresh)).rejects.toBeInstanceOf(SlugTakenError);
    // Revenir à son ancienne adresse est permis.
    await renameSlug(id, slug);
    expect((await getEstablishment(id))?.slug).toBe(slug);
  });

  it("le nouveau propriétaire a tout ; l'ancien reste gérant, ou s'en va", async () => {
    const { id, owner } = await place();
    const [first, second] = [await user(), await user()];
    await transferOwnership(id, first, true);
    expect((await getEstablishment(id))?.ownerId).toBe(first.id);
    expect((await getMember(id, first.id))?.role).toBe("owner");
    expect((await getMember(id, owner.id))?.role).toBe("manager");
    await transferOwnership(id, second, false);
    expect(await getMember(id, first.id)).toBeNull();
    expect((await getUser(first.id))?.establishmentIds).not.toContain(id);
    expect((await getUser(second.id))?.establishmentIds).toContain(id);
  });

  it("un compte se retrouve par son adresse", async () => {
    const profile = await user();
    expect((await findUserByEmail(profile.email))?.id).toBe(profile.id);
    expect(await findUserByEmail("personne@demo.test")).toBeNull();
  });

  it("les essais d'avant l'ouverture suivent sa date, les autres non", async () => {
    const opening = Date.now() + 40 * DAY;
    const early = await place({ subscription: startTrial("menu", Date.now(), { openingAt: opening }) });
    const normal = await place({ subscription: startTrial("menu", Date.now()) });
    const paid = await place({ subscription: { ...startTrial("menu", Date.now(), { openingAt: opening }), periodEndsAt: opening } });
    const target = Date.now() + 90 * DAY;
    const slugs = await moveEarlyTrials(target);
    expect(slugs).toContain(early.slug);
    expect((await getEstablishment(early.id))!.subscription!.trialEndsAt).toBe(target);
    expect((await getEstablishment(normal.id))!.subscription!.trialEndsAt).not.toBe(target);
    expect((await getEstablishment(paid.id))!.subscription!.trialEndsAt).not.toBe(target);
  });
});

describe("prospects, aide, activité, erreurs", () => {
  it("un numéro déjà connu n'entre pas deux fois, même dans la même liste", async () => {
    const phone = `22507${String(Date.now()).slice(-8)}`;
    const line = { name: unique("resto"), contact: "", district: "", phone, note: "" };
    expect(await addProspects([line, line, { ...line, phone: "" }])).toBe(2);
    expect(await addProspects([line])).toBe(0);
    expect((await listProspects()).some((prospect) => prospect.phone === phone)).toBe(true);
  });

  it("un gérant n'a pas plus de cinq questions sans réponse", async () => {
    const { id, owner } = await place();
    const ask = () => createHelp({ establishmentId: id, establishmentName: "x", userId: owner.id, userName: "Awa", subject: "s", text: "t" });
    for (let index = 0; index < 5; index += 1) expect(await ask()).not.toBeNull();
    expect(await ask()).toBeNull();
    expect(await listHelpOf(id)).toHaveLength(5);
  });

  it("l'activité dit le premier et le dernier jour", async () => {
    const { id } = await place();
    expect(await activityOf(id)).toEqual({ firstDay: null, lastDay: null, lastOrderAt: null });
    const stats = adminDb().collection("establishments").doc(id).collection("stats");
    const day = (ago: number) => new Date(Date.now() - ago * DAY).toISOString().slice(0, 10);
    await stats.doc(day(90)).set({ scans: 1 });
    expect(await activityOf(id)).toMatchObject({ firstDay: day(90), lastDay: null });
    await stats.doc(day(9)).set({ scans: 4 });
    await stats.doc(day(3)).set({ scans: 4 });
    expect(await activityOf(id)).toMatchObject({ firstDay: day(90), lastDay: day(3) });
  });

  it("une journée finie ne s'additionne qu'une fois", async () => {
    const { id } = await place();
    const date = new Date(Date.now() - 5 * DAY).toISOString().slice(0, 10);
    await adminDb().collection("platformStats").doc(date).delete();
    await adminDb().collection("establishments").doc(id).collection("stats").doc(date).set({ scans: 7, orders: 2, revenue: 5000 });
    const { days, settled } = await platformDays([id], 8);
    expect(days.find((day) => day.date === date)).toMatchObject({ scans: 7, orders: 2, revenue: 5000, active: 1 });
    expect(settled.some((day) => day.date === date)).toBe(true);
    expect(days.at(-1)!.date).toBe(new Date().toISOString().slice(0, 10));
    await keepDays(settled);
    expect((await platformDays([], 8)).days.find((day) => day.date === date)?.scans).toBe(7);
    await Promise.all(settled.map((day) => adminDb().collection("platformStats").doc(day.date).delete()));
  });

  it("la fiche de l'administration garde notes et étiquettes, à part de l'établissement", async () => {
    const { id } = await place();
    await saveAdminFile(id, { note: "à revoir", tags: ["pilote"] });
    expect(await getAdminFile(id)).toMatchObject({ note: "à revoir", tags: ["pilote"], handover: null });
    expect(JSON.stringify(await getEstablishment(id))).not.toContain("à revoir");
  });

  it("les mêmes erreurs se comptent ensemble, et une rafale n'écrit qu'une fois", async () => {
    await clearErrors();
    const message = unique("boum");
    const note = () => recordError({ message, path: "/x", side: "server" });
    const count = async () => (await listErrors()).filter((error) => error.message === message).map((error) => error.count);
    for (let index = 0; index < 4; index += 1) await note();
    expect(await count()).toEqual([1]);
    await new Promise((resolve) => setTimeout(resolve, 5_200));
    await note();
    expect(await count()).toEqual([2]);
  });
});
