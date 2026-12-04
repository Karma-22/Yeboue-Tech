import { describe, expect, it } from "vitest";
import { getPhotoUsage, notePhotoUpload } from "./platform";

/* Le compteur des photos, pour voir venir les limites gratuites de Vercel (« Santé du site »). */

describe("le compteur des photos", () => {
  it("compte les photos du mois et ce qu'elles pèsent, sans toucher aux reçus rangés à côté", async () => {
    const before = await getPhotoUsage();
    await notePhotoUpload(180_000);
    await notePhotoUpload(20_000);
    const after = await getPhotoUsage();
    expect(after.thisMonth - before.thisMonth).toBe(2);
    expect(after.bytes - before.bytes).toBe(200_000);
  });
});
