import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Créer mon compte" };

/**
 * Le formulaire est sur la scène commune à la connexion et à l'inscription
 * (src/app/(acces)/layout.tsx). La page ne fait que vérifier la session.
 */
export default async function SignUpPage() {
  const session = await getSession();
  if (session) redirect(session.emailVerified ? "/app" : "/verification");
  return null;
}
