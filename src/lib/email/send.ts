import "server-only";

import { site } from "@/config/site";
import { codeEmail, renderEmail, type Email } from "./template";

export type { Email } from "./template";

/*
 * L'envoi des e-mails (ARCHITECTURE.md §3.1 bis). Le service est choisi par la configuration :
 * - BREVO_API_KEY et BREVO_SENDER définis : Brevo (choisi le 28 novembre 2026) ;
 * - sinon RESEND_API_KEY défini : Resend ;
 * - sinon : rien ne part, et le contenu s'écrit dans la console du serveur (c'est le cas en développement).
 * Pour brancher un autre service, il suffit d'ajouter une façon d'envoyer dans `deliver`.
 */

type Body = { html: string; text: string };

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
  });
  if (!response.ok) throw new Error(`L'e-mail n'a pas pu partir par Resend (${response.status}).`);
}

async function deliver(email: Email, body: Body): Promise<void> {
  const brevoKey = process.env.BREVO_API_KEY;
  const brevoSender = process.env.BREVO_SENDER;
  if (brevoKey && brevoSender) return viaBrevo(brevoKey, brevoSender, email, body);

  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) return viaResend(resendKey, email, body);

  console.log(
    `\n──────── E-mail non envoyé (aucun service configuré) ────────\nPour : ${email.to}\nObjet : ${email.subject}\n\n${body.text}\n─────────────────────────────────────────────────────────────\n`,
  );
}

export async function sendEmail(email: Email): Promise<void> {
  await deliver(email, renderEmail(email));
}

/**
 * Envoie le code à 6 chiffres. Un envoi raté ne fait pas planter la page : la
 * cause s'écrit dans le journal du serveur, et la personne peut redemander un
 * code. Rend `false` dans ce cas.
 */
export async function sendCodeEmail(to: string, code: string, purpose: "verify" | "reset"): Promise<boolean> {
  try {
    await sendEmail(codeEmail(to, code, purpose));
    return true;
  } catch (error) {
    console.error("L'e-mail du code n'est pas parti :", error instanceof Error ? error.message : error);
    return false;
  }
}
