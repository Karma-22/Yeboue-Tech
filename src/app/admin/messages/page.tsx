import type { Metadata } from "next";
import Link from "next/link";
import { announce, answer, mailAnnouncement, setStatus, stopAnnouncement } from "@/app/admin/messages/actions";
import { Empty, Views } from "@/components/admin/parts";
import { QuickForm } from "@/components/admin/quick-form";
import { ActionButton } from "@/components/dashboard/controls";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { PLANS } from "@/config/plans";
import { isRunning } from "@/lib/admin/announcements";
import { now } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/admin";
import { adminCan } from "@/lib/auth/admin-roles";
import { listHelp } from "@/lib/db/crm";
import { listAnnouncements } from "@/lib/db/settings";
import type { Announcement, HelpRequest } from "@/lib/db/types";
import { formatDate, formatDateTime } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Messages" };

const AUDIENCES: Record<Announcement["audience"], string> = {
  all: "Tous les établissements",
  trial: "Ceux qui sont à l'essai",
  paying: "Ceux qui paient",
  menu: `Offre ${PLANS.menu.name}`,
  menu_orders: `Offre ${PLANS.menu_orders.name}`,
};
const STATUSES: Record<HelpRequest["status"], { label: string; tone: "warning" | "success" | "neutral" }> = {
  open: { label: "Sans réponse", tone: "warning" },
  answered: { label: "Répondu", tone: "success" },
  closed: { label: "Classé", tone: "neutral" },
};

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  const { role } = await requireAdmin("messages");
  const all = (await searchParams).vue === "toutes";
  const canAnnounce = adminCan(role, "announce");
  const [requests, announcements] = await Promise.all([listHelp(), canAnnounce ? listAnnouncements() : []]);
  const at = now();
  const open = requests.filter((request) => request.status === "open");
  const shown = all ? requests : open;

  return (
    <>
      <PageHeader title="Messages" description="Les questions des gérants, et ce que vous voulez dire à tous." />
      <Views
        items={[
          { href: "/admin/messages", label: "Sans réponse", current: !all, count: open.length },
          { href: "/admin/messages?vue=toutes", label: "Toutes", current: all, count: requests.length },
        ]}
      />
      <div className="grid gap-6">
        {shown.length === 0 ? (
          <Empty>{all ? "Aucun gérant n'a encore écrit." : "Personne n'attend de réponse."}</Empty>
        ) : (
          shown.map((request) => (
            <Section key={request.id} title={request.subject} description={`${request.userName} · ${formatDateTime(request.createdAt)}`}>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <Badge tone={STATUSES[request.status].tone}>{STATUSES[request.status].label}</Badge>
                <Link href={`/admin/etablissements/${request.establishmentId}`} className="text-sm font-semibold underline underline-offset-4">
                  {request.establishmentName}
                </Link>
              </div>
              <p className="whitespace-pre-line">{request.text}</p>
              {request.answer && <p className="mt-4 rounded-md bg-surface-sunken px-4 py-3 text-sm whitespace-pre-line">{request.answer}</p>}
              <div className="mt-5 grid gap-3">
                <QuickForm
                  action={answer.bind(null, request.id)}
                  size="sm"
                  submit={request.answer ? "Remplacer la réponse" : "Répondre"}
                  variant={request.answer ? "outline" : "primary"}
                  fields={[{ name: "answer", label: "Votre réponse", kind: "textarea", hint: "Elle s'affiche dans son espace, et part par e-mail.", rows: 3 }]}
                />
                <div>
                  {request.status === "closed" ? (
                    <ActionButton variant="ghost" size="sm" action={setStatus.bind(null, request.id, "open")}>
                      Rouvrir
                    </ActionButton>
                  ) : (
                    <ActionButton variant="ghost" size="sm" action={setStatus.bind(null, request.id, "closed")}>
                      Classer
                    </ActionButton>
                  )}
                </div>
              </div>
            </Section>
          ))
        )}

        {canAnnounce && (
          <Section title="Annonces" description="Un bandeau en haut de tous les tableaux de bord concernés. Les clients des restaurants ne le voient pas.">
            {announcements.length > 0 && (
              <ul className="mb-6 divide-y divide-line">
                {announcements.slice(0, 12).map((announcement) => {
                  const running = isRunning(announcement, at);
                  return (
                    <li key={announcement.id} className="grid gap-2 py-4 first:pt-0">
                      <p className={running ? "font-semibold" : "text-fg-muted"}>{announcement.text}</p>
                      <div className="flex flex-wrap items-center gap-3 text-sm text-fg-muted">
                        <Badge tone={running ? "success" : "neutral"}>{running ? "Affichée" : "Terminée"}</Badge>
                        {AUDIENCES[announcement.audience]} · depuis le {formatDate(announcement.startsAt)}
                        {announcement.endsAt && ` · jusqu'au ${formatDate(announcement.endsAt)}`}
                        {announcement.mailed !== undefined && ` · ${announcement.mailed} e-mail${announcement.mailed > 1 ? "s" : ""}`}
                      </div>
                      {running && (
                        <div className="flex flex-wrap gap-2">
                          <ActionButton variant="outline" size="sm" action={stopAnnouncement.bind(null, announcement.id)}>
                            Retirer
                          </ActionButton>
                          {announcement.mailed === undefined && (
                            <ActionButton variant="ghost" size="sm" action={mailAnnouncement.bind(null, announcement.id)} confirm="Envoyer aussi cette annonce par e-mail aux propriétaires concernés ?">
                              L&apos;envoyer aussi par e-mail
                            </ActionButton>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <QuickForm
              action={announce}
              columns={2}
              size="sm"
              variant="outline"
              submit="Afficher l'annonce"
              fields={[
                { name: "text", label: "Le texte", kind: "textarea", rows: 2, wide: true, placeholder: "Dimanche de 2 h à 3 h, le site sera en travaux. Vos menus resteront en ligne." },
                { name: "audience", label: "Pour qui", kind: "select", options: Object.entries(AUDIENCES) },
                { name: "tone", label: "Ton", kind: "select", options: [["info", "Information"], ["warning", "Attention"]] },
                { name: "endsAt", label: "Dernier jour affiché", kind: "date", optional: true },
              ]}
            />
          </Section>
        )}
      </div>
    </>
  );
}
