import { isDemoProject } from "@/lib/firebase/emulators";

/*
 * Les réglages des e-mails, lus et contrôlés avant tout envoi (ARCHITECTURE.md §3.1 bis).
 * Les erreurs de copier-coller les plus courantes sont reconnues ici, pour que
 * le site dise laquelle au lieu de se taire. Aucune valeur n'en sort.
 */

export type EmailProblem =
  | "rien-de-regle"
  | "cle-absente"
  | "expediteur-absent"
  | "cle-smtp"
  | "cle-dans-expediteur"
  | "expediteur-invalide";

export const EMAIL_PROBLEMS: Record<EmailProblem, string> = {
  "rien-de-regle": "aucun service d'e-mails n'est réglé (BREVO_API_KEY et BREVO_SENDER)",
  "cle-absente": "BREVO_API_KEY est absente ou vide",
  "expediteur-absent": "BREVO_SENDER est absent ou vide",
  "cle-smtp": "BREVO_API_KEY contient une clé SMTP (xsmtpsib-…) : il faut une clé API (xkeysib-…)",
  "cle-dans-expediteur": "BREVO_SENDER contient une clé : il faut y mettre l'adresse e-mail de l'expéditeur",
  "expediteur-invalide": "BREVO_SENDER n'est pas une adresse e-mail",
};

export type EmailConfig =
  | { kind: "brevo"; key: string; sender: string }
  | { kind: "resend"; key: string }
  /** En développement : rien ne part, l'e-mail s'écrit dans la console. */
  | { kind: "console" }
  | { kind: "problem"; problem: EmailProblem };

type Env = Record<string, string | undefined>;

/** Une valeur collée à la main traîne souvent un espace, un retour à la ligne ou des guillemets. */
function clean(value: string | undefined): string {
  return (value ?? "").trim().replace(/^["']|["']$/g, "").trim();
}

const isEmail = (value: string) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(value);
const isBrevoKey = (value: string) => /^x(?:key|smtp)sib-/.test(value);

/** Le service qui enverra les e-mails, ou ce qui l'en empêche. */
export function emailConfig(env: Env = process.env): EmailConfig {
  const problem = (name: EmailProblem): EmailConfig => ({ kind: "problem", problem: name });
  const key = clean(env.BREVO_API_KEY);
  const sender = clean(env.BREVO_SENDER);

  if (key || sender) {
    if (isBrevoKey(sender)) return problem("cle-dans-expediteur");
    if (!key) return problem("cle-absente");
    if (!sender) return problem("expediteur-absent");
    if (key.startsWith("xsmtpsib-")) return problem("cle-smtp");
    if (!isEmail(sender)) return problem("expediteur-invalide");
    return { kind: "brevo", key, sender };
  }

  const resend = clean(env.RESEND_API_KEY);
  if (resend) return { kind: "resend", key: resend };

  // Le nom du projet est inscrit dans le site à sa construction : il faut l'écrire en toutes lettres.
  const project = env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  return env.NODE_ENV !== "production" || isDemoProject(project) ? { kind: "console" } : problem("rien-de-regle");
}

/**
 * Retire les clés d'un texte avant qu'il n'aille dans le journal. Le message
 * d'erreur d'un service peut recopier ce qu'on lui a envoyé, et celui de Node
 * la valeur d'un en-tête mal formé.
 */
export function maskSecrets(text: string, env: Env = process.env): string {
  const values = [env.BREVO_API_KEY, env.BREVO_SENDER, env.RESEND_API_KEY]
    .flatMap((value) => [value ?? "", clean(value)])
    .filter((value) => value.length >= 8 && !isEmail(value));
  return values
    .reduce((masked, value) => masked.replaceAll(value, "[clé masquée]"), text)
    .replace(/x(?:key|smtp)sib-[\w-]+/g, "[clé masquée]");
}
