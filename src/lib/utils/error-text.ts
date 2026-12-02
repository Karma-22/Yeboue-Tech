/*
 * Ce qu'on garde d'une erreur : de quoi la retrouver, sans rien de personnel.
 * Les adresses e-mail, les numéros et les longues suites (jetons, codes de table,
 * identifiants) sont remplacés. Pur : il se teste.
 */

export function cleanMessage(message: string): string {
  return message
    .split("\n")[0]
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "(e-mail)")
    .replace(/\+?\d[\d ]{7,}\d/g, "(numéro)")
    .replace(/[A-Za-z0-9_-]{24,}/g, "(code)")
    .trim()
    .slice(0, 240);
}

/** « /le-palmier/t/12-k3f9x2?x=1 » devient « /le-palmier/t/(…) » : le code d'une table ne se garde pas. */
export function cleanPath(path: string): string {
  return path
    .split(/[?#]/)[0]
    .replace(/\/t\/[^/]+/, "/t/(…)")
    .replace(/\/(commande|invitation|acces|recu)\/[^/]+/, "/$1/(…)")
    .replace(/\/[A-Za-z0-9_-]{18,}(?=\/|$)/g, "/(…)")
    .slice(0, 120);
}
