import { site } from "@/config/site";

/*
 * Le gabarit de tous les e-mails de la plateforme (ARCHITECTURE.md §3.1 bis).
 * Les messageries lisent mal le HTML moderne : mise en page en tableaux, styles
 * en ligne, et aucune image en SVG. Le logo animé est un GIF
 * (public/email/logo.gif, `node scripts/email-logo.mjs`) : c'est la seule
 * animation que Gmail joue. Les chiffres du code se soulèvent en plus dans
 * Apple Mail, qui lit les animations CSS ; ailleurs, ils restent simplement en place.
 */

export interface Email {
  to: string;
  subject: string;
  /** Le titre, en grand sous le logo. */
  title: string;
  /** Le texte d'aperçu, affiché par la messagerie à côté de l'objet. */
  preheader?: string;
  /** La phrase d'ouverture. */
  intro: string;
  /** Un code à mettre en évidence, s'il y en a un. */
  code?: string;
  /** Un bouton, s'il y en a un. */
  action?: { label: string; url: string };
  /** La phrase de fin, en petit. */
  outro: string;
  /** La ligne sous le cadre, quand ce n'est pas la réponse à une demande. */
  footnote?: string;
  /** Des lignes à lire une par une : « Nom : Awa Koné ». */
  lines?: string[];
}

/** Le numéro à appeler : celui des réglages du site. */
export interface EmailContact {
  whatsapp: string;
  display: string;
}

const CONTACT: EmailContact = { whatsapp: site.contact.whatsapp, display: site.contact.phoneDisplay };

// Les couleurs de la charte (Yeboue-Tech-charte/charte.md).
const INK = "#14213D";
const EMBER = "#F2622E";
const IVORY = "#FAF6EF";
const CARD = "#FFFFFF";
const MUTED = "#4B5468";
const LINE = "#E9E1D3";
const ON_INK_MUTED = "#C5CBD8";

// La police de la marque quand la messagerie la connaît, sinon une police système proche.
const DISPLAY = "'Bricolage Grotesque','Segoe UI',Helvetica,Arial,sans-serif";
const SANS = "'Segoe UI',Helvetica,Arial,sans-serif";

/** Le texte devient du HTML inoffensif : un nom d'établissement ne doit jamais casser l'e-mail. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Le code en cases, comme sur la page `/verification`. Six cases tiennent sur l'écran d'un petit téléphone. */
function codeBoxes(code: string): string {
  const cells = [...code]
    .map(
      (digit, index) =>
        `<td class="yt-cell" style="padding:0 3px;"><div class="yt-digit yt-d${index + 1}" style="width:38px;height:52px;border:2px solid ${INK};border-radius:12px;background:${IVORY};font:700 26px/52px ${DISPLAY};color:${INK};text-align:center;">${escapeHtml(digit)}</div></td>`,
    )
    .join("");
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:28px auto 8px;"><tr>${cells}</tr></table>`;
}

function button(action: NonNullable<Email["action"]>): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px;"><tr><td style="border-radius:12px;background:${EMBER};"><a href="${escapeHtml(action.url)}" style="display:inline-block;padding:15px 28px;font:700 16px ${SANS};color:${INK};text-decoration:none;border-radius:12px;">${escapeHtml(action.label)}</a></td></tr></table>`;
}

export function renderEmail(email: Email, contact: EmailContact = CONTACT): { html: string; text: string } {
  const host = new URL(site.url).host;
  const whatsapp = `https://wa.me/${contact.whatsapp}`;
  const footnote = email.footnote ?? `Cet e-mail fait suite à une demande faite sur ${host} avec votre adresse.`;
  // Un texte de plusieurs lignes garde ses retours à la ligne.
  const paragraph = (value: string) => escapeHtml(value).replace(/\n/g, "<br>");
  const preheader = escapeHtml(email.preheader ?? email.intro);

  const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(email.subject)}</title>
<style>
body{margin:0;padding:0;}
@media (max-width:520px){.yt-pad{padding-left:22px !important;padding-right:22px !important;}}
@media (max-width:380px){.yt-cell{padding:0 2px !important;}.yt-digit{width:32px !important;height:46px !important;font-size:22px !important;line-height:46px !important;}}
@media (prefers-reduced-motion:no-preference){
.yt-digit{animation:yt-rise .6s cubic-bezier(.2,.9,.3,1.35) both;animation-delay:.6s;}
.yt-d2{animation-delay:.68s;}.yt-d3{animation-delay:.76s;}.yt-d4{animation-delay:.84s;}.yt-d5{animation-delay:.92s;}.yt-d6{animation-delay:1s;}
}
@keyframes yt-rise{from{transform:translateY(12px);}to{transform:translateY(0);}}
</style>
</head>
<body style="margin:0;padding:0;background:${IVORY};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${IVORY};">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${IVORY};">
<tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background:${CARD};border:1px solid ${LINE};border-radius:24px;">
<tr><td class="yt-pad" style="padding:32px 36px 0;">
<img src="${site.url}/email/logo.gif" width="240" height="59" alt="${escapeHtml(site.name)}" style="display:block;width:240px;max-width:100%;height:auto;border:0;outline:none;text-decoration:none;">
</td></tr>
<tr><td class="yt-pad" style="padding:28px 36px 0;">
<h1 style="margin:0 0 12px;font:700 26px/1.25 ${DISPLAY};letter-spacing:-0.01em;color:${INK};">${escapeHtml(email.title)}</h1>
<p style="margin:0;font:16px/1.6 ${SANS};color:${INK};">${paragraph(email.intro)}</p>
${email.lines ? `<p style="margin:18px 0 0;padding:16px 18px;background:${IVORY};border-radius:12px;font:15px/1.7 ${SANS};color:${INK};">${email.lines.map(escapeHtml).join("<br>")}</p>\n` : ""}${email.code ? codeBoxes(email.code) : ""}${email.action ? button(email.action) : ""}
<p style="margin:20px 0 0;font:14px/1.6 ${SANS};color:${MUTED};">${escapeHtml(email.outro)}</p>
</td></tr>
<tr><td class="yt-pad" style="padding:28px 36px 0;"><div style="height:1px;line-height:1px;font-size:1px;background:${LINE};">&nbsp;</div></td></tr>
<tr><td class="yt-pad" style="padding:18px 36px 28px;font:14px/1.6 ${SANS};color:${MUTED};">
Une question ? Écrivez-nous sur WhatsApp au <a href="${whatsapp}" style="color:${INK};font-weight:700;text-decoration:underline;">${escapeHtml(contact.display)}</a>.
</td></tr>
<tr><td class="yt-pad" style="background:${INK};border-radius:0 0 23px 23px;padding:26px 36px;">
<p style="margin:0;font:700 18px/1.2 ${DISPLAY};color:${IVORY};">${escapeHtml(site.name)}</p>
<p style="margin:6px 0 0;font:14px/1.5 ${SANS};color:${ON_INK_MUTED};">Votre carte en ligne, votre QR Code sur les tables.</p>
<p style="margin:14px 0 0;font:13px/1.5 ${SANS};"><a href="${site.url}" style="color:${IVORY};text-decoration:underline;">${escapeHtml(host)}</a><span style="color:${ON_INK_MUTED};"> · ${escapeHtml(site.contact.city)}, Côte d'Ivoire</span></p>
</td></tr>
</table>
<p style="margin:18px 0 0;font:12px/1.6 ${SANS};color:${MUTED};text-align:center;">${escapeHtml(footnote)}</p>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    email.title,
    email.intro,
    email.lines?.join("\n"),
    email.code,
    email.action?.url,
    email.outro,
    `${site.name} · ${site.url} · WhatsApp ${contact.display}`,
  ]
    .filter(Boolean)
    .join("\n\n");
  return { html, text };
}

/** L'e-mail du code à 6 chiffres : vérifier l'adresse, changer de mot de passe, ou ouvrir l'administration. */
export function codeEmail(to: string, code: string, purpose: "verify" | "reset" | "admin"): Email {
  if (purpose === "admin") {
    return {
      to,
      subject: `${code} : votre code d'administration`,
      title: "Ouvrir l'administration",
      preheader: `Votre code : ${code}. Il est valable 10 minutes.`,
      intro: "Quelqu'un vient de se connecter à l'administration avec votre mot de passe, depuis un appareil que nous ne connaissons pas. Si c'est vous, saisissez ce code :",
      code,
      outro: "Si ce n'est pas vous, ne donnez ce code à personne et changez votre mot de passe tout de suite : quelqu'un le connaît.",
    };
  }
  return purpose === "verify"
    ? {
        to,
        subject: `${code} est votre code ${site.name}`,
        title: "Confirmez votre adresse",
        preheader: `Votre code : ${code}. Il est valable 10 minutes.`,
        intro: `Bienvenue chez ${site.name}. Pour confirmer votre adresse e-mail, saisissez ce code sur la page de vérification :`,
        code,
        outro: "Le code est valable 10 minutes. Si vous n'avez pas créé de compte, ignorez ce message.",
      }
    : {
        to,
        subject: `${code} : votre code pour changer de mot de passe`,
        title: "Changez votre mot de passe",
        preheader: `Votre code : ${code}. Il est valable 10 minutes.`,
        intro: "Vous avez demandé à changer de mot de passe. Saisissez ce code pour en choisir un nouveau :",
        code,
        outro: "Le code est valable 10 minutes. Si vous n'avez rien demandé, ignorez ce message : votre mot de passe ne change pas.",
      };
}
