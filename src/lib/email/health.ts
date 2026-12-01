import "server-only";

import { emailConfig, type EmailProblem } from "./config";

/*
 * Les e-mails peuvent-ils partir ? (ARCHITECTURE.md §3.1 bis) La réponse tient
 * en un mot, montré par /api/health : elle ne contient aucune valeur, et aucun
 * e-mail n'est envoyé pour l'obtenir.
 */

export type EmailHealth =
  | "pret"
  | "console"
  | "resend"
  | EmailProblem
  | "cle-refusee"
  | "adresse-ip-bloquee"
  | "compte-en-validation"
  | "envoi-pas-active"
  | "expediteur-inconnu"
  | "expediteur-non-verifie"
  /** La clé et le compte sont bons, mais la clé n'a pas le droit de lire les expéditeurs. */
  | "pret-expediteur-non-controle"
  /** Brevo connaît la clé, mais elle n'a pas le droit de lire le compte : rien ne peut être contrôlé d'ici. */
  | "non-controlable"
  | "brevo-injoignable";

interface BrevoAccount {
  relay?: { enabled?: boolean };
}
interface BrevoSenders {
  senders?: { email?: string; active?: boolean }[];
}

type Answer<T> = { ok: true; data: T } | { ok: false; state: EmailHealth };

async function ask<T>(path: "account" | "senders", key: string): Promise<Answer<T>> {
  try {
    const response = await fetch(`https://api.brevo.com/v3/${path}`, {
      headers: { "api-key": key, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (response.ok) return { ok: true, data: (await response.json()) as T };

    const { code = "", message = "" } = (await response.json().catch(() => ({}))) as { code?: string; message?: string };
    // Une clé « restreinte » qui n'a pas ce droit : ce n'est ni une mauvaise clé, ni un compte fermé.
    if (/access denied for resource/i.test(message)) return { ok: false, state: "non-controlable" };
    if (code === "account_under_validation") return { ok: false, state: "compte-en-validation" };
    // Brevo répond « 401 » dans deux cas bien différents : la clé est fausse, ou l'adresse du serveur est bloquée.
    if (response.status === 401) {
      return { ok: false, state: /\bIP\b|not verified/i.test(message) ? "adresse-ip-bloquee" : "cle-refusee" };
    }
    if (response.status === 403 || code === "permission_denied") return { ok: false, state: "envoi-pas-active" };
    return { ok: false, state: "brevo-injoignable" };
  } catch {
    return { ok: false, state: "brevo-injoignable" };
  }
}

/** Contrôle les réglages, puis le compte Brevo : sa clé, son droit d'envoyer, et l'expéditeur. */
export async function inspectEmail(): Promise<EmailHealth> {
  const config = emailConfig();
  if (config.kind === "problem") return config.problem;
  if (config.kind !== "brevo") return config.kind;

  const account = await ask<BrevoAccount>("account", config.key);
  if (!account.ok) return account.state;
  if (account.data.relay?.enabled === false) return "envoi-pas-active";

  const senders = await ask<BrevoSenders>("senders", config.key);
  if (!senders.ok) return senders.state === "non-controlable" ? "pret-expediteur-non-controle" : senders.state;
  const sender = senders.data.senders?.find((entry) => entry.email?.toLowerCase() === config.sender.toLowerCase());
  if (!sender) return "expediteur-inconnu";
  return sender.active ? "pret" : "expediteur-non-verifie";
}

const KEEP_MS = 5 * 60 * 1000;
let last: { at: number; state: Promise<EmailHealth> } | null = null;

/** Comme `inspectEmail`, mais gardé cinq minutes : l'adresse est publique, elle ne doit pas servir à harceler Brevo. */
export function emailHealth(now = Date.now()): Promise<EmailHealth> {
  if (!last || now - last.at > KEEP_MS) last = { at: now, state: inspectEmail() };
  return last.state;
}
