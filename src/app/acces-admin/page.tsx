import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/(auth)/actions";
import { GateForm } from "@/components/admin/gate-form";
import { LogoMark } from "@/components/brand/logo";
import { adminGate, getAdmin } from "@/lib/auth/admin";
import { pendingDevCode } from "@/lib/auth/codes";
import { getSession } from "@/lib/auth/session-core";

export const metadata: Metadata = { title: "Ouvrir l'administration", robots: { index: false } };

/** La porte de l'administration. Elle ne montre rien de ce qu'il y a derrière. */
export default async function AdminGatePage() {
  if (!(await getSession())) redirect("/connexion");
  const gate = await adminGate();
  if (!gate) redirect("/app");
  if (await getAdmin()) redirect("/admin");
  const devCode = await pendingDevCode(gate.session.userId, "admin");
  const hasPassword = gate.record.providerData.some((provider) => provider.providerId === "password");

  return (
    <main className="grid min-h-dvh place-items-center bg-surface px-5 py-12">
      <div className="w-full max-w-md">
        <LogoMark className="size-11" />
        <h1 className="type-display-3 mt-7">{gate.trusted ? "Toujours vous ?" : "Nouvel appareil."}</h1>
        <p className="mt-3 text-fg-muted">
          {gate.trusted
            ? "Une connexion à l'administration dure douze heures. Confirmez que c'est bien vous."
            : "Pour ouvrir l'administration sur cet appareil, nous envoyons un code à votre adresse e-mail. Il sera reconnu pendant trente jours."}
        </p>
        <GateForm password={gate.trusted && hasPassword} />
        {devCode && (
          <p className="mt-6 rounded-md bg-surface-sunken px-4 py-3 text-sm text-fg-muted">
            En local, aucun e-mail ne part. Le code : <strong className="font-display text-fg">{devCode}</strong>
          </p>
        )}
        <div className="mt-10 flex flex-wrap gap-5 text-sm font-semibold">
          <Link href="/app" className="underline underline-offset-4">
            Retour à mes établissements
          </Link>
          <form action={signOut}>
            <button type="submit" className="underline underline-offset-4">
              Me déconnecter
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
