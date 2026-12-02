import "server-only";

import { site } from "@/config/site";
import { getSettings } from "@/lib/settings/load";
import { contactOf } from "@/lib/settings/types";
import { EMAIL_PROBLEMS, emailConfig, maskSecrets } from "./config";
import { codeEmail, renderEmail, type Email } from "./template";

export type { Email } from "./template";

/*
 * L'envoi des e-mails (ARCHITECTURE.md §3.1 bis). Le service est choisi par la configuration (config.ts) :
 * - BREVO_API_KEY et BREVO_SENDER : Brevo (choisi le 28 novembre 2026) ;
 * - sinon RESEND_API_KEY : Resend ;
 * - sinon, en développement, l'e-mail s'écrit dans la console du serveur ; en ligne, l'envoi échoue.
 * Pour brancher un autre service, il suffit d'ajouter une façon d'envoyer dans `deliver`.
 */

type Body = { html: string; text: string };

/** Au-delà, on abandonne : la personne attend devant sa page d'inscription. */
const TIMEOUT_MS = 15_000;

async function viaBrevo(key: string, sender: string, email: Email, body: Body): Promise<void> {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: { name: site.name, email: sender },
      to: [{ email: email.to }],
      // Sans nom de domaine, Brevo affiche une adresse à lui comme expéditeur : les réponses reviennent quand même ici.
      replyTo: { name: site.name, email: sender },
      subject: email.subject,
      htmlContent: body.html,
      textContent: body.text,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    // Brevo dit pourquoi : compte en cours de validation, adresse IP bloquée, expéditeur non vérifié…
    const reason = await response.text().catch(() => "");
    throw new Error(`Brevo a refusé l'e-mail (${response.status}) : ${reason.slice(0, 300)}`);
  }
}

async function viaResend(key: string, email: Email, body: Body): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? `${site.name} <onboarding@resend.dev>`,
      to: email.to,
      subject: email.subject,
      html: body.html,
      text: body.text,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`L'e-mail n'a pas pu partir par Resend (${response.status}).`);
}

async function deliver(email: Email, body: Body): Promise<void> {
  const config = emailConfig();
  switch (config.kind) {
    case "brevo":
      return viaBrevo(config.key, config.sender, email, body);
    case "resend":
      return viaResend(config.key, email, body);
    case "problem":
      throw new Error(EMAIL_PROBLEMS[config.problem]);
    case "console":
      console.log(
        `\n──────── E-mail non envoyé (aucun service configuré) ────────\nPour : ${email.to}\nObjet : ${email.subject}\n\n${body.text}\n─────────────────────────────────────────────────────────────\n`,
      );
  }
}

export async function sendEmail(email: Email): Promise<void> {
  await deliver(email, renderEmail(email, contactOf(await getSettings())));
}

/** Comme `sendEmail`, mais ne fait jamais échouer l'appelant : vrai si l'e-mail est parti. */
export async function trySendEmail(email: Email): Promise<boolean> {
  try {
    await sendEmail(email);
    return true;
  } catch (error) {
    console.error("Un e-mail n'est pas parti :", maskSecrets(error instanceof Error ? error.message : String(error)));
    return false;
  }
}

/**
 * Envoie le code à 6 chiffres. Un envoi raté ne fait pas planter la page : la
 * cause s'écrit dans le journal du serveur (sans aucune clé), et la personne
 * peut redemander un code. Rend `false` dans ce cas.
 */
export async function sendCodeEmail(to: string, code: string, purpose: "verify" | "reset" | "admin"): Promise<boolean> {
  try {
    await sendEmail(codeEmail(to, code, purpose));
    return true;
  } catch (error) {
    console.error("L'e-mail du code n'est pas parti :", maskSecrets(error instanceof Error ? error.message : String(error)));
    return false;
  }
}
