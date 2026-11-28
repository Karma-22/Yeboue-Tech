import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertWritable, forgetLockState, LOCK_PATH } from "./core";
import { getLock } from "./system";
import { adminDb } from "@/lib/firebase/admin";
import { runAlarm } from "@/lib/security/alarm";
import type { Tolerance } from "@/lib/security/watch";

/*
 * L'alarme de la base (REPONSES.md, section J), essayée sur les émulateurs :
 * des documents disparaissent, la base se verrouille, plus rien ne s'écrit,
 * puis on lève le verrou. Une collection propre à ce test évite de gêner les autres.
 */

const run = Date.now().toString(36);
const collection = `alarmtest_${run}`;
const watched: Record<string, Tolerance> = { [collection]: "jamais" };

async function clearAlarm() {
  const system = adminDb().collection(LOCK_PATH.collection);
  await Promise.all([system.doc(LOCK_PATH.doc).delete(), system.doc("watch").delete()]);
  forgetLockState();
}

beforeAll(clearAlarm);
afterAll(clearAlarm);

describe("l'alarme de la base", () => {
  it("verrouille la base quand des documents disparaissent, puis rouvre", async () => {
    const docs = adminDb().collection(collection);
    await Promise.all(["a", "b", "c"].map((id) => docs.doc(id).set({ n: id })));

    expect((await runAlarm(watched)).outcome).toBe("premier-comptage");
    await docs.doc("d").set({ n: "d" });
    expect((await runAlarm(watched)).outcome).toBe("ok");
    await assertWritable();

    await Promise.all(["a", "b"].map((id) => docs.doc(id).delete()));
    const alarm = await runAlarm(watched);
    expect(alarm.outcome).toBe("alarme");
    expect(alarm.drops).toEqual([{ collection, before: 4, after: 2 }]);

    const lock = await getLock();
    expect(lock?.before?.[collection]).toBe(4);
    await expect(assertWritable()).rejects.toMatchObject({ name: "LockedError" });
    expect((await runAlarm(watched)).outcome).toBe("deja-verrouillee");

    await clearAlarm();
    await assertWritable();
  });
});
