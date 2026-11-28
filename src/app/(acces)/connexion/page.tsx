import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Connexion" };

/**
 * Le formulaire est sur la scène commune à la connexion et à l'inscription
 * (src/app/(acces)/layout.tsx). La page vérifie la session et rend le message
 * à afficher au-dessus du formulaire, s'il y en a un.
 */
export default async function SignInPage({ searchParams }: PageProps<"/connexion">) {
  const session = await getSession();
  if (session) redirect(session.emailVerified ? "/app" : "/verification");
  const params = await searchParams;
  if (params?.motdepasse !== "change") return null;

  return (
    <p role="status" className="mt-6 rounded-md bg-success-soft px-4 py-3 text-sm font-medium text-success-text">
      Votre mot de passe est changé. Connectez-vous avec le nouveau.
    </p>
  );
}
