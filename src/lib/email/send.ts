import "server-only";

import nodemailer from "nodemailer";
import { site } from "@/config/site";
import { codeEmail, renderEmail, type Email } from "./template";

export type { Email } from "./template";

/*
 * L'envoi des e-mails (ARCHITECTURE.md §3.1 bis). Le service est choisi par la configuration :
 * - RESEND_API_KEY défini : Resend, une fois le nom de domaine acheté ;
 * - sinon GMAIL_USER et GMAIL_APP_PASSWORD définis : Gmail, depuis l'adresse réservée au site ;
 * - sinon : rien ne part, et le contenu s'écrit dans la console du serveur (c'est le cas en développement).
 * Pour brancher un autre service, il suffit d'ajouter une façon d'envoyer dans `deliver`.
 */

type Body = { html: string; text: string };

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

async function viaGmail(user: string, password: string, email: Email, body: Body): Promise<void> {
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    // Google affiche le mot de passe d'application en quatre groupes : les espaces ne comptent pas.
    auth: { user, pass: password.replace(/\s+/g, "") },
  });
  try {
    await transport.sendMail({
      from: { name: site.name, address: user },
      to: email.to,
      subject: email.subject,
      html: body.html,
      text: body.text,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`L'e-mail n'a pas pu partir par Gmail : ${reason}`);
  }
}

async function deliver(email: Email, body: Body): Promise<void> {
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) return viaResend(resendKey, email, body);

  const gmailUser = process.env.GMAIL_USER;
  const gmailPassword = process.env.GMAIL_APP_PASSWORD;
  if (gmailUser && gmailPassword) return viaGmail(gmailUser, gmailPassword, email, body);

  console.log(
    `\n──────── E-mail non envoyé (aucun service configuré) ────────\nPour : ${email.to}\nObjet : ${email.subject}\n\n${body.text}\n─────────────────────────────────────────────────────────────\n`,
  );
}

export async function sendEmail(email: Email): Promise<void> {
  await deliver(email, renderEmail(email));
}

export function sendCodeEmail(to: string, code: string, purpose: "verify" | "reset"): Promise<void> {
  return sendEmail(codeEmail(to, code, purpose));
}
