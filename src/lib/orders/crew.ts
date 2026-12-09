import "server-only";

import { hasRole } from "@/lib/db/establishments";
import type { Establishment, Member } from "@/lib/db/types";
import { dependsOnCrew, stationOf, type Station } from "./stations";

/** Le poste de la personne connectée (ARCHITECTURE.md §2). Une lecture de plus, et seulement pour un serveur. */
export async function stationIn({ establishment, member }: { establishment: Establishment; member: Member }): Promise<Station> {
  const kitchen = dependsOnCrew(member.role) ? await hasRole(establishment.id, "kitchen") : false;
  return stationOf(member.role, { kitchen });
}
