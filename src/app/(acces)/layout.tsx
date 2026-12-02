import { AuthSwitch } from "@/components/auth/auth-switch";
import { getSettings, nextOpening } from "@/lib/settings/load";
import { formatDate } from "@/lib/utils/format";

/** Ce que l'inscription doit dire avant qu'on la remplisse : elle est fermée, sur invitation, ou le site n'est pas encore ouvert. */
async function signupNotice(): Promise<string | null> {
  const [{ signups }, opening] = await Promise.all([getSettings(), nextOpening()]);
  if (signups === "closed") return "Les inscriptions ne sont pas encore ouvertes. Écrivez-nous sur WhatsApp : nous vous préviendrons.";
  if (signups === "invite") return "Les inscriptions se font sur invitation pour le moment : ouvrez le lien que nous vous avons envoyé.";
  if (opening !== null) {
    return `Le site ouvre le ${formatDate(opening)}. Préparez votre carte dès maintenant : vos jours gratuits commencent ce jour-là.`;
  }
  return null;
}

/**
 * Connexion et inscription : une même scène, qui bascule de l'une à l'autre
 * (src/components/auth/auth-switch.tsx, ARCHITECTURE.md §17). Elle reste en
 * place d'une page à l'autre, c'est ce qui permet la bascule. Chaque page ne
 * fournit que ses vérifications et, pour la connexion, son message éventuel.
 */
export default async function AccessLayout({ children }: LayoutProps<"/">) {
  const { trialDays } = await getSettings();
  return (
    <AuthSwitch trialDays={trialDays} signupNotice={await signupNotice()}>
      {children}
    </AuthSwitch>
  );
}
