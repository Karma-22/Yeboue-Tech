/*
 * Qui ouvre quoi dans l'administration (ARCHITECTURE.md §3.2). Le fondateur a
 * tout ; un collaborateur n'a que sa partie. Ce fichier est pur : il se teste.
 */

export const TEAM_ROLES = ["support", "sales", "accounting"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];
export type AdminRole = "founder" | TeamRole;

export const ADMIN_RIGHTS = [
  "home",
  "test",
  "establishments.view",
  "establishments.open",
  "establishments.create",
  "establishments.edit",
  "establishments.delete",
  "accounts.view",
  "accounts.help",
  "accounts.edit",
  "payments.view",
  "payments.edit",
  "prospects",
  "messages",
  "announce",
  "stats",
  "templates",
  "settings",
  "health",
  "journal",
  "security",
] as const;
export type AdminRight = (typeof ADMIN_RIGHTS)[number];

const RIGHTS: Record<TeamRole, readonly AdminRight[]> = {
  support: ["home", "test", "establishments.view", "establishments.open", "accounts.view", "accounts.help", "messages"],
  sales: ["home", "test", "establishments.view", "establishments.create", "prospects", "stats"],
  accounting: ["home", "establishments.view", "payments.view", "payments.edit"],
};

/** Aucune page ne donne « fondateur » : cette marque ne vient que du script, sur l'ordinateur du fondateur. */
export function adminCan(role: AdminRole, right: AdminRight): boolean {
  return role === "founder" || RIGHTS[role].includes(right);
}

export const isTeamRole = (value: unknown): value is TeamRole => TEAM_ROLES.includes(value as TeamRole);

/** Le rôle que portent les marques d'un compte. La marque du fondateur l'emporte. */
export function roleOfClaims(claims: Record<string, unknown> | undefined): AdminRole | null {
  if (claims?.superAdmin === true) return "founder";
  return isTeamRole(claims?.adminRole) ? claims.adminRole : null;
}

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  founder: "Fondateur",
  support: "Aide aux gérants",
  sales: "Commercial",
  accounting: "Comptable",
};

export const ADMIN_ROLE_HINTS: Record<TeamRole, string> = {
  support: "Établissements, comptes (renvoyer un code), messages. Ni argent, ni réglages.",
  sales: "Prospects, créer un établissement pour un client, statistiques, mode test.",
  accounting: "Paiements et établissements, en lecture. Ni comptes, ni réglages.",
};

/** Une connexion à l'administration dure douze heures ; ensuite, on redemande le mot de passe. */
export const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;
/** Un appareil reconnu par code l'est pendant trente jours. */
export const ADMIN_DEVICE_MS = 30 * 24 * 60 * 60 * 1000;
