import "server-only";

import { site } from "@/config/site";
import { countDocuments, getLock, getWatchState, lockDatabase, saveWatchState } from "@/lib/db/system";
import { sendAlert } from "./alert";
import { alarmMessage, findDrops, WATCHED, type Drop, type Tolerance } from "./watch";

/*
 * Un passage de l'alarme (REPONSES.md, section J), lancé toutes les 5 minutes
 * par GitHub via /api/surveillance :
 * 1. si la base est déjà verrouillée, on ne fait rien de plus ;
 * 2. on compte les documents et on compare au comptage précédent ;
 * 3. en cas de chute : on verrouille d'abord, on prévient ensuite.
 */

export type AlarmOutcome = "premier-comptage" | "ok" | "alarme" | "deja-verrouillee" | "effacement-en-cours";

export async function runAlarm(
  watched: Record<string, Tolerance> = WATCHED,
): Promise<{ outcome: AlarmOutcome; drops: Drop[] }> {
  if (await getLock()) return { outcome: "deja-verrouillee", drops: [] };

  const now = Date.now();
  const counts = await countDocuments(Object.keys(watched));
  const previous = await getWatchState();
  if (!previous) {
    await saveWatchState({ counts, checkedAt: now });
    return { outcome: "premier-comptage", drops: [] };
  }

  // L'administration efface un restaurant de test ou vide la corbeille : on recompte au passage suivant.
  if ((previous.pausedUntil ?? 0) > now) return { outcome: "effacement-en-cours", drops: [] };

  const drops = findDrops(previous.counts, counts, watched);
  if (drops.length === 0) {
    await saveWatchState({ counts, checkedAt: now });
    return { outcome: "ok", drops };
  }

  // Le comptage d'avant la chute n'est pas remplacé : c'est lui qui dit ce qu'il faut retrouver.
  const reason = drops.map(({ collection, before, after }) => `${collection} ${before} → ${after}`).join(", ");
  await lockDatabase(reason, { before: previous.counts, after: counts });
  await sendAlert(alarmMessage(drops, site.url));
  return { outcome: "alarme", drops };
}
