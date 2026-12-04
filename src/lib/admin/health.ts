import "server-only";

import type { Light } from "@/components/admin/parts";
import { getBackupState, getLock, getWatchState } from "@/lib/db/system";
import { emailHealth, type EmailHealth } from "@/lib/email/health";
import { getPhotoUsage } from "@/lib/db/platform";
import { photoPlace, photosReady as reachPhotos, VERCEL_FREE } from "@/lib/storage/photos";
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

/** L'espace des photos répond-il ? Gardé dix minutes : l'administration se rafraîchit souvent. */
let photos: { at: number; state: Promise<boolean> } | null = null;
function photosReady(): Promise<boolean> {
  const at = Date.now();
  if (!photos || at - photos.at > HOUR / 6) photos = { at, state: reachPhotos() };
  return photos.state;
}

const megabytes = (bytes: number) => `${Math.round(bytes / 1_000_000)} Mo`;

/** Chez Vercel, ce qui compte : ce qu'on approche des limites gratuites. Au-delà, les photos seraient bloquées 30 jours. */
async function photoCheck(ready: boolean): Promise<Check> {
  const name = "Photos";
  if (!ready) {
    return { id: "photos", name, light: "bad", text: "L'espace des photos ne répond pas : un restaurant ne peut pas ajouter de photo (REPONSES.md O.9)." };
  }
  if (photoPlace() === "firebase") return { id: "photos", name, light: "good", text: "Les photos sont rangées chez Firebase." };
  const usage = await getPhotoUsage().catch(() => ({ thisMonth: 0, bytes: 0 }));
  const share = Math.max(usage.thisMonth / VERCEL_FREE.photosPerMonth, usage.bytes / VERCEL_FREE.bytes);
  const text = `Chez Vercel, gratuit : ${usage.thisMonth} photos ajoutées ce mois-ci sur ${VERCEL_FREE.photosPerMonth}, ${megabytes(usage.bytes)} rangés sur 1 000.`;
  if (share >= 0.9) return { id: "photos", name, light: "bad", text: `${text} Au-delà, Vercel bloque les photos 30 jours : passez-les chez Firebase.` };
  return { id: "photos", name, light: share >= 0.7 ? "warning" : "good", text: share >= 0.7 ? `${text} La limite approche.` : text };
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
    await photoCheck(storage),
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
