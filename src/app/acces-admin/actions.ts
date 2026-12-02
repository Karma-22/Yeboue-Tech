"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { adminGate, trustDevice } from "@/lib/auth/admin";
import { checkCode, issueCode } from "@/lib/auth/codes";
import { isBadCredentials, signInAs, signInWithPassword } from "@/lib/auth/identity";
import { startSession } from "@/lib/auth/session-core";
import { logAdminAction } from "@/lib/db/admin";
import { rememberFounder } from "@/lib/db/team";
import { sendCodeEmail, trySendEmail } from "@/lib/email/send";
import { site } from "@/config/site";
import { formatDateTime } from "@/lib/utils/format";
import { allow } from "@/lib/utils/rate-limit";
import { codeSchema, parseForm, type FormState } from "@/lib/validation/forms";

/*
 * La porte de l'administration (ARCHITECTURE.md §3.2). Sur un appareil inconnu :
 * un code reçu par e-mail. Après douze heures : le mot de passe, ou un code.
 */

export async function sendAdminCode(): Promise<FormState> {
  const gate = await adminGate();
  if (!gate) redirect("/app");
  const issued = await issueCode(gate.session.userId, "admin");
  if (!issued.ok) {
    return {
      message:
        issued.reason === "too-soon"
          ? `Un code vient de partir. Vous pourrez en redemander un dans ${Math.ceil(issued.waitMs / 1000)} secondes.`
          : "Trop de codes demandés. Réessayez dans une heure.",
    };
  }
  if (!(await sendCodeEmail(gate.session.email, issued.code, "admin"))) {
    return { message: "L'e-mail n'a pas pu partir. Dans le terminal du projet, « npm run admin -- votre-adresse --prod --code » donne un code de secours." };
  }
  return { ok: true, message: `Un code est parti à ${gate.session.email}. Il est valable 10 minutes.` };
}

export async function checkAdminCode(_previous: FormState, formData: FormData): Promise<FormState> {
  const gate = await adminGate();
  if (!gate) redirect("/app");
  const parsed = parseForm(codeSchema, formData);
  if ("state" in parsed) return { message: parsed.state.errors?.code };
  const { userId, email } = gate.session;
  const result = await checkCode(userId, "admin", parsed.data.code);
  if (result === "wrong") return { message: "Ce code n'est pas le bon. Vérifiez et réessayez." };
  if (result === "expired") return { message: "Ce code a expiré. Demandez-en un nouveau." };
  if (result === "locked") return { message: "Trop d'essais. Demandez un nouveau code." };

  const label = await trustDevice(userId);
  // Le code prouve autant qu'un mot de passe : la connexion repart pour douze heures.
  await startSession(await signInAs(userId));
  if (gate.role === "founder") await rememberFounder(userId, email);
  await logAdminAction({
    adminId: userId,
    adminName: gate.record.displayName || email,
    action: "Nouvel appareil dans l'administration",
    targetId: userId,
    details: label,
  });
  after(() =>
    trySendEmail({
      to: email,
      subject: "Nouvel appareil dans votre administration",
      title: "Un nouvel appareil ouvre votre administration",
      intro: `Le code reçu par e-mail vient d'être saisi sur un nouvel appareil.`,
      lines: [`Appareil : ${label}`, `Le : ${formatDateTime(Date.now())}`],
      action: { label: "Voir mes appareils", url: `${site.url}/admin/securite` },
      outro: "Si ce n'est pas vous : changez votre mot de passe tout de suite, puis fermez cet appareil dans Administration, Sécurité.",
      footnote: "Message de sécurité, envoyé à chaque nouvel appareil.",
    }),
  );
  redirect("/admin");
}

export async function confirmPassword(_previous: FormState, formData: FormData): Promise<FormState> {
  const gate = await adminGate();
  if (!gate) redirect("/app");
  if (!gate.trusted) return { message: "Cet appareil n'est pas encore reconnu : demandez un code." };
  if (!allow(`admin-mdp:${gate.session.userId}`, 8, 10 * 60_000)) return { message: "Trop d'essais. Réessayez dans dix minutes, ou demandez un code." };
  try {
    await startSession(await signInWithPassword(gate.session.email, String(formData.get("password") ?? "")));
  } catch (error) {
    if (isBadCredentials(error)) return { message: "Ce mot de passe n'est pas le bon." };
    throw error;
  }
  redirect("/admin");
}
