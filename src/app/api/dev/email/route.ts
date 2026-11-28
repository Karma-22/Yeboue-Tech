import { codeEmail, renderEmail } from "@/lib/email/template";
import { isDemoProject } from "@/lib/firebase/emulators";

/*
 * Affiche l'e-mail du code dans le navigateur, pour le regarder sans l'envoyer :
 *   /api/dev/email              l'e-mail de vérification de l'adresse
 *   /api/dev/email?type=reset   l'e-mail du mot de passe oublié
 *
 * Ne fonctionne qu'avec le projet factice des émulateurs : avec un vrai projet
 * Firebase, cette adresse répond « introuvable ».
 */

export function GET(request: Request) {
  if (!isDemoProject(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID)) return new Response(null, { status: 404 });

  const purpose = new URL(request.url).searchParams.get("type") === "reset" ? "reset" : "verify";
  const { html } = renderEmail(codeEmail("awa@exemple.ci", "482915", purpose));
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
