import "server-only";

import { unstable_cache } from "next/cache";
import type { PanelState } from "@/lib/billing/panel";
import { ANNOUNCEMENTS_TAG } from "@/lib/db/core";
import { listAnnouncements } from "@/lib/db/settings";
import type { Announcement } from "@/lib/db/types";

const stored = unstable_cache(() => listAnnouncements(30), ["announcements"], { tags: [ANNOUNCEMENTS_TAG], revalidate: 600 });

/** Cette annonce concerne-t-elle un établissement dans cet état ? */
export function isFor(announcement: Pick<Announcement, "audience">, panel: Pick<PanelState, "state" | "plan">): boolean {
  switch (announcement.audience) {
    case "all":
      return true;
    case "trial":
      return panel.state === "trial";
    case "paying":
      return panel.state === "active" || panel.state === "grace";
    default:
      return panel.plan?.id === announcement.audience;
  }
}

export const isRunning = (announcement: Pick<Announcement, "startsAt" | "endsAt">, now: number) =>
  announcement.startsAt <= now && (announcement.endsAt === null || announcement.endsAt > now);

/** Les annonces à montrer dans un tableau de bord, les plus récentes d'abord. Deux au plus : au-delà, personne ne lit. */
export async function currentAnnouncements(panel: PanelState): Promise<Announcement[]> {
  const now = Date.now();
  const all = await stored().catch(() => []);
  return all.filter((entry) => isRunning(entry, now) && isFor(entry, panel)).slice(0, 2);
}
