import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { adminDb } from "@/lib/firebase/admin";
import { NUDGE_AFTER_MS } from "@/lib/orders/rules";
import { ME } from "@/lib/orders/tab";
import { createReview, getOrder, hasReview, nudgeOrder, setOrderStatus, TransitionError } from "./orders";
import { joinTab, sendTab } from "./tabs";

/* Ce qui ne se vérifie qu'avec une vraie base : qui peut faire avancer une commande, les relances, les avis. */

const establishmentId = `commandes-${Date.now().toString(36)}`;
const seat = { establishmentId, tableId: "t7", tableLabel: "Salle — Table 7" };
const items = [{ id: "alloco", name: "Alloco", price: 1500, available: true }];
const order = (id: string) => adminDb().collection("establishments").doc(establishmentId).collection("orders").doc(id);

beforeAll(async () => {
  await adminDb().collection("establishments").doc(establishmentId).collection("tables").doc(seat.tableId).set({ number: 7, label: seat.tableLabel, zoneId: "z" });
});

/** Une commande toute neuve, dans une addition à elle. */
async function place() {
  const device = `tel-${randomUUID()}`;
  const joined = await joinTab(seat, device, "new");
  if (joined.kind !== "in") throw new Error("la table devait s'ouvrir");
  const result = await sendTab(seat, joined.tab.id, device, 1, randomUUID(), [{ kind: "line", who: ME, itemId: "alloco", quantity: 2 }], items);
  if (!result.ok) throw new Error(result.problem);
  return result.order;
}

describe("une commande", () => {
  it("ne s'annule par le client que tant qu'elle n'est pas acceptée, et il ne peut rien faire d'autre", async () => {
    const { id } = await place();
    await expect(setOrderStatus(establishmentId, id, "accepted", { by: "guest" })).rejects.toThrow(TransitionError);
    await setOrderStatus(establishmentId, id, "accepted");
    await expect(setOrderStatus(establishmentId, id, "cancelled", { by: "guest" })).rejects.toThrow(TransitionError);
    expect(await setOrderStatus(establishmentId, id, "cancelled")).toMatchObject({ cancelledBy: "staff" });
    const second = await place();
    expect(await setOrderStatus(establishmentId, second.id, "cancelled", { by: "guest" })).toMatchObject({ status: "cancelled", cancelledBy: "guest" });
  });

  it("deux serveurs ne la traitent pas deux fois", async () => {
    const { id } = await place();
    const results = await Promise.allSettled([setOrderStatus(establishmentId, id, "accepted"), setOrderStatus(establishmentId, id, "accepted")]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  });

  it("ne se relance qu'après deux minutes, trois fois au plus", async () => {
    const { id } = await place();
    expect(await nudgeOrder(establishmentId, id)).toBeNull();
    await order(id).update({ createdAt: Date.now() - NUDGE_AFTER_MS });
    for (let count = 1; count <= 3; count += 1) {
      expect(await nudgeOrder(establishmentId, id)).toMatchObject({ nudges: count });
      // Trop tôt pour recommencer.
      expect(await nudgeOrder(establishmentId, id)).toBeNull();
      await order(id).update({ nudgedAt: Date.now() - NUDGE_AFTER_MS });
    }
    expect(await nudgeOrder(establishmentId, id)).toBeNull();
    expect((await getOrder(establishmentId, id))?.nudges).toBe(3);
  });

  it("reçoit un avis par téléphone et par addition, jamais deux", async () => {
    const review = { rating: 5, comment: "Très bon", orderId: null, tabId: "addition" };
    expect(await hasReview(establishmentId, "addition-tel-koffi")).toBe(false);
    expect(await createReview(establishmentId, "addition-tel-koffi", review)).toBe(true);
    expect(await createReview(establishmentId, "addition-tel-koffi", { ...review, rating: 1 })).toBe(false);
    expect(await createReview(establishmentId, "addition-tel-awa", review)).toBe(true);
    expect(await hasReview(establishmentId, "addition-tel-koffi")).toBe(true);
  });
});
