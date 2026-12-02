/*
 * Les règles de l'alarme de la base (REPONSES.md, section J).
 *
 * Toutes les 5 minutes, on compte les documents de chaque collection et on
 * compare au comptage précédent. Une baisse anormale veut dire que quelqu'un,
 * ou un bogue, est en train de vider la base : on verrouille et on prévient.
 */

/**
 * « jamais » : le site n'efface jamais ces documents, la moindre baisse est anormale.
 * « parfois » : les gérants en effacent au quotidien (un plat, une catégorie, une salle) :
 * seule une forte baisse d'un coup alerte.
 */
export type Tolerance = "jamais" | "parfois";

export const WATCHED: Record<string, Tolerance> = {
  establishments: "jamais",
  users: "jamais",
  slugs: "jamais",
  orders: "jamais",
  reviews: "jamais",
  stats: "jamais",
  payments: "jamais",
  adminLogs: "jamais",
  paymentClaims: "jamais",
  helpRequests: "jamais",
  prospects: "parfois",
  categories: "parfois",
  items: "parfois",
  zones: "parfois",
  tables: "parfois",
  // Les vieux paniers jamais envoyés s'effacent au fil des jours.
  tabs: "parfois",
  members: "parfois",
};

/** Les noms à écrire dans le message d'alerte. */
export const LABELS: Record<string, string> = {
  establishments: "établissements",
  users: "comptes",
  slugs: "adresses de pages",
  orders: "commandes",
  reviews: "avis",
  stats: "statistiques",
  payments: "paiements",
  adminLogs: "journal d'administration",
  paymentClaims: "paiements annoncés",
  helpRequests: "demandes d'aide",
  prospects: "prospects",
  categories: "catégories",
  items: "plats et articles",
  zones: "salles",
  tables: "tables",
  tabs: "additions",
  members: "membres d'équipe",
};

/** Pour « parfois » : on tolère jusqu'à 50 documents effacés en 5 minutes, ou 30 % s'il y en a beaucoup. */
const TOLERATED_COUNT = 50;
const TOLERATED_SHARE = 0.3;

export type Counts = Record<string, number>;

export interface Drop {
  collection: string;
  before: number;
  after: number;
}

/** Les collections qui ont baissé plus que permis entre deux comptages. */
export function findDrops(previous: Counts, current: Counts, watched: Record<string, Tolerance> = WATCHED): Drop[] {
  const drops: Drop[] = [];
  for (const [collection, tolerance] of Object.entries(watched)) {
    const before = previous[collection];
    const after = current[collection];
    // Une collection ajoutée à la liste depuis le dernier comptage n'a pas encore de point de comparaison.
    if (before === undefined || after === undefined) continue;
    const lost = before - after;
    if (lost <= 0) continue;
    const allowed = tolerance === "jamais" ? 0 : Math.max(TOLERATED_COUNT, Math.floor(before * TOLERATED_SHARE));
    if (lost > allowed) drops.push({ collection, before, after });
  }
  return drops;
}

/** Le message envoyé sur Telegram ou WhatsApp quand l'alarme se déclenche. */
export function alarmMessage(drops: Drop[], siteUrl: string): string {
  const lines = drops.map(({ collection, before, after }) => `• ${LABELS[collection] ?? collection} : ${before} → ${after}`);
  return [
    "🚨 Yéboué Tech : alarme de la base de données.",
    "",
    "Des données viennent de disparaître en quelques minutes :",
    ...lines,
    "",
    "La base est verrouillée : plus rien ne peut être modifié ni effacé depuis le site. Les menus restent visibles.",
    "",
    "À faire : vérifier ce qui s'est passé, restaurer la dernière sauvegarde, puis lever le verrou (REPONSES.md, section J).",
    siteUrl,
  ].join("\n");
}
