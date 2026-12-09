import type { OrderStatus, Role } from "@/lib/db/types";

/*
 * Qui fait quoi pendant le service (ARCHITECTURE.md §2 et §6.6). La cuisine
 * répond aux commandes et les dit prêtes ; la salle sert, prend les commandes
 * de vive voix et encaisse ; le propriétaire et le gérant font tout.
 */

/** Le poste : ce que montre l'écran des commandes, et les gestes permis. */
export type Station = "kitchen" | "floor" | "all";

/** Ce qu'on sait de l'équipe : a-t-elle un compte « Cuisine » ? */
export interface Crew {
  kitchen: boolean;
}

/** Une équipe sans compte « Cuisine » : le serveur répond lui-même aux commandes, il fait donc tout. */
export function stationOf(role: Role, crew: Crew): Station {
  if (role === "kitchen") return "kitchen";
  if (role === "waiter") return crew.kitchen ? "floor" : "all";
  return "all";
}

/** Le rôle ne suffit-il pas à dire le poste ? Seul le serveur dépend de l'équipe. */
export const dependsOnCrew = (role: Role) => role === "waiter";

const MOVES: Record<Station, OrderStatus[]> = {
  kitchen: ["accepted", "rejected", "ready", "cancelled"],
  floor: ["served"],
  all: ["accepted", "rejected", "ready", "served", "cancelled"],
};

/** Ce poste peut-il faire passer une commande à cet état ? */
export function canMove(station: Station, to: OrderStatus): boolean {
  return MOVES[station].includes(to);
}

/** La salle et l'argent : « + Ajouter », « + Table », « Payée », « Rouvrir ». Jamais la cuisine. */
export function handlesTables(station: Station): boolean {
  return station !== "kitchen";
}

/* ——— Qui est prévenu ——— */

/** `kitchen` : il y a une commande à préparer. `floor` : un plat est prêt. */
export type Audience = "kitchen" | "floor";

/**
 * Les membres à prévenir. Une commande sonne en cuisine, chez le propriétaire
 * et le gérant, et chez tout le monde s'il n'y a personne en cuisine. « Prête »
 * prévient les serveurs, ou le propriétaire et le gérant s'il n'y en a pas.
 */
export function audienceOf(members: { userId: string; role: Role }[], audience: Audience): Set<string> {
  const managers = members.filter((member) => member.role === "owner" || member.role === "manager");
  const ids = (list: typeof members) => new Set(list.map((member) => member.userId));
  if (audience === "kitchen") {
    const cooks = members.filter((member) => member.role === "kitchen");
    return ids(cooks.length > 0 ? [...cooks, ...managers] : members);
  }
  const waiters = members.filter((member) => member.role === "waiter");
  return ids(waiters.length > 0 ? waiters : managers);
}
