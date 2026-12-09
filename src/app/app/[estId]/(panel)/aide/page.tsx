import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { HelpForm } from "@/components/dashboard/help-form";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { whatsappUrl } from "@/config/site";
import { requireAccess } from "@/lib/auth/session";
import { listHelpOf } from "@/lib/db/crm";
import { getSettings } from "@/lib/settings/load";
import { contactOf } from "@/lib/settings/types";
import { formatDateTime } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Aide" };

/** Poser une question à l'équipe de la plateforme, et lire ses réponses. */
export default async function HelpPage({ params }: PageProps<"/app/[estId]/aide">) {
  const { estId } = await params;
  const { establishment } = await requireAccess(estId, "page.edit");
  const requests = await listHelpOf(estId);
  const contact = contactOf(await getSettings());

  return (
    <>
      <PageHeader title="Aide" description="Posez votre question ici : nous répondons au même endroit, et par e-mail." />
      <div className="grid gap-6">
        <Section title="Votre question">
          <HelpForm establishmentId={estId} />
          <a
            href={whatsappUrl(`Bonjour, j'ai une question au sujet de « ${establishment.name} ».`, contact.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            // Le numéro passe à la ligne sur un petit téléphone, plutôt que de pousser la carte hors de l'écran.
            className={buttonStyles({ variant: "ghost", className: "mt-3 h-auto min-h-11 py-2 text-left whitespace-normal" })}
          >
            <MessageCircle aria-hidden="true" className="size-4" />
            C&apos;est urgent : WhatsApp {contact.display}
          </a>
        </Section>

        {requests.length > 0 && (
          <Section title="Vos questions">
            <ul className="divide-y divide-line">
              {requests.map((request) => (
                <li key={request.id} className="grid gap-2 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-semibold">{request.subject}</p>
                    <Badge tone={request.status === "open" ? "warning" : "success"}>{request.status === "open" ? "En attente" : "Répondu"}</Badge>
                  </div>
                  <p className="text-sm whitespace-pre-line text-fg-muted">{request.text}</p>
                  {request.answer && (
                    <p className="rounded-md bg-surface-sunken px-4 py-3 text-sm whitespace-pre-line">{request.answer}</p>
                  )}
                  <p className="text-xs text-fg-subtle">{formatDateTime(request.createdAt)}</p>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </>
  );
}
