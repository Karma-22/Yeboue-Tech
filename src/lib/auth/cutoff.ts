/*
 * « Fermer ses connexions » : les connexions ouvertes avant un instant ne valent
 * plus rien. Pur : il se teste.
 *
 * Firebase ne date une connexion qu'à la seconde près (`auth_time`). Une
 * connexion ouverte dans la même seconde que la fermeture, juste avant elle,
 * porterait la même seconde : on arrondit donc la fermeture à la seconde
 * suivante. Une connexion ouverte juste après, dans cette même seconde, est
 * refusée aussi : il suffit de se reconnecter un instant plus tard.
 */

/** L'instant à retenir quand on ferme les connexions d'un compte. */
export function sessionsCutoff(now: number): number {
  return Math.ceil((now + 1) / 1000) * 1000;
}

/** Cette connexion a-t-elle été fermée ? `authTime` est en secondes, `sessionsFrom` en millisecondes. */
export function isClosedSession(sessionsFrom: number | undefined, authTime: number): boolean {
  return (sessionsFrom ?? 0) > authTime * 1000;
}
