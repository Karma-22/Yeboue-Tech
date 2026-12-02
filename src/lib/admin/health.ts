import "server-only";

import type { Light } from "@/components/admin/parts";
import { getBackupState, getLock, getWatchState } from "@/lib/db/system";
import { emailHealth, type EmailHealth } from "@/lib/email/health";
import { adminStorage } from "@/lib/firebase/admin";
import { pushPublicKey } from "@/lib/push/notify";
import { formatDateTime } from "@/lib/utils/format";

/* L'état de chaque partie du site, en un mot (ARCHITECTURE.md §6.10). Rien ici ne montre une clé. */

export interface Check {
  id: "email" | "database" | "photos" | "push" | "backup" | "alarm";
  name: string;
  light: Light;
  text: string;
}

export interface Health {
  checks: Check[];
  worst: Light;
  /** Ce qui ne va pas, en quelques mots : « E-mails en panne ». */
  summary: string;
}

const HOUR = 60 * 60 * 1000;

const EMAIL_TEXTS: Partial<Record<EmailHealth, [Light, string]>> = {
  pret: ["good", "Les e-mails partent par Brevo."],
  resend: ["good", "Les e-mails partent par Resend."],
  console: ["off", "En local, les e-mails s'écrivent dans la console du serveur."],
  "pret-expediteur-non-controle": ["good", "Les e-mails partent ; l'expéditeur n'a pas pu être contrôlé."],
  "non-controlable": ["warning", "La clé de Brevo n'a pas le droit de lire le compte : envoyez un e-mail d'essai pour savoir."],
  "brevo-injoignable": ["warning", "Brevo ne répond pas pour l'instant."],
};

const HUGE: [Light, string] = ["bad", "Les e-mails ne partent pas."];

/** Le bucket des photos répond-il ? Gardé dix minutes : l'administration se rafraîchit souvent. */
let photos: { at: number; state: Promise<boolean> } | null = null;
function photosReady(): Promise<boolean> {
  const at = Date.now();
  if (!photos || at - photos.at > HOUR / 6) {
    photos = {
      at,
      state: (async () => {
        try {
          const [exists] = await adminStorage().bucket().exists();
          return exists;
        } catch {
          return false;
        }
      })(),
    };
  }
  return photos.state;
}

const ORDER: Light[] = ["bad", "warning", "off", "good"];

export async function checkHealth(): Promise<Health> {
  const at = Date.now();
  const [email, lock, watch, backup, storage] = await Promise.all([emailHealth(), getLock(), getWatchState(), getBackupState(), photosReady()]);
  const [emailLight, emailText] = EMAIL_TEXTS[email] ?? [HUGE[0], `${HUGE[1]} Cause : ${email} (REPONSES.md, section K).`];
  const checks: Check[] = [
    { id: "email", name: "E-mails", light: emailLight, text: emailText },
    lock
      ? { id: "database", name: "Base de données", light: "bad", text: `Verrouillée le ${formatDateTime(lock.since)} : ${lock.reason} Rien ne s'enregistre plus (REPONSES.md J.6).` }
      : { id: "database", name: "Base de données", light: "good", text: "Elle répond, et elle est ouverte en écriture." },
    storage
      ? { id: "photos", name: "Photos", light: "good", text: "Les restaurants peuvent envoyer leurs photos." }
      : { id: "photos", name: "Photos", light: "bad", text: "Le stockage n'est pas ouvert : un restaurant ne peut pas ajouter de photo (REPONSES.md N.1)." },
    pushPublicKey()
      ? { id: "push", name: "Notifications", light: "good", text: "Les téléphones peuvent s'inscrire." }
      : { id: "push", name: "Notifications", light: "off", text: "PUSH_PRIVATE_KEY n'est pas réglée : aucun téléphone ne sonne écran éteint." },
    !backup
      ? { id: "backup", name: "Sauvegarde de la nuit", light: "off", text: "Aucune sauvegarde n'a encore été faite (REPONSES.md J.5)." }
      : { id: "backup", name: "Sauvegarde de la nuit", light: at - backup.at < 30 * HOUR ? "good" : "bad", text: `La dernière : ${formatDateTime(backup.at)}, ${backup.documents} documents.` },
    !watch
      ? { id: "alarm", name: "Alarme", light: "off", text: "Elle n'a encore jamais compté la base (REPONSES.md J.5)." }
      : { id: "alarm", name: "Alarme", light: at - watch.checkedAt < HOUR ? "good" : "warning", text: `Son dernier passage : ${formatDateTime(watch.checkedAt)}.` },
  ];
  const worst = ORDER.find((light) => checks.some((check) => check.light === light)) ?? "good";
  const names = checks.filter((check) => check.light === worst).map((check) => check.name);
  const words: Record<Light, string> = { good: "Tout va bien", bad: "en panne", warning: "à voir", off: "pas réglé" };
  return { checks, worst, summary: worst === "good" ? words.good : `${names.join(", ")} : ${words[worst]}` };
}
