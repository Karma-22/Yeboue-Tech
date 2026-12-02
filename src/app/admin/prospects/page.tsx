import type { Metadata } from "next";
import Link from "next/link";
import { addProspect, followUp, importProspects, removeProspect, saveProspectMessage } from "@/app/admin/prospects/actions";
import { Empty, Fold, Views } from "@/components/admin/parts";
import { QuickForm } from "@/components/admin/quick-form";
import { WhatsappButton } from "@/components/admin/whatsapp-button";
import { ActionButton } from "@/components/dashboard/controls";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { site } from "@/config/site";
import { loadRows, now } from "@/lib/admin/data";
import { prospectText } from "@/lib/admin/prospect-text";
import { requireAdmin } from "@/lib/auth/admin";
import { listProspects, PROSPECT_LABELS } from "@/lib/db/crm";
import { PROSPECT_STATUSES, type ProspectStatus } from "@/lib/db/types";
import { listUsers } from "@/lib/db/users";
import { getSettings } from "@/lib/settings/load";
import { csvDay } from "@/lib/utils/csv";
import { formatDate } from "@/lib/utils/format";
import { formatPhone, whatsappLink } from "@/lib/utils/phone";
import { plainText } from "@/lib/utils/plain-text";

export const metadata: Metadata = { title: "Prospects" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const TONES = { new: "neutral", contacted: "accent", interested: "signal", meeting: "warning", won: "success", lost: "neutral" } as const;

async function load() {
  const [prospects, users, rows, settings] = await Promise.all([listProspects(), listUsers(2000), loadRows(), getSettings()]);
  // Un prospect qui s'est inscrit est reconnu par son numéro.
  const signedUp = new Set([...users.map((user) => user.phone), ...rows.clients.map(({ establishment }) => establishment.whatsapp)].filter(Boolean));
  return { prospects, signedUp, settings, at: now() };
}

export default async function ProspectsPage({ searchParams }: PageProps<"/admin/prospects">) {
  await requireAdmin("prospects");
  const query = await searchParams;
  const { prospects, signedUp, settings, at } = await load();
  const view = first(query.vue) as ProspectStatus | "relancer" | "";
  const search = plainText(first(query.q).trim());
  const isDue = (prospect: (typeof prospects)[number]) => prospect.nextAt !== null && prospect.nextAt <= at && prospect.status !== "won" && prospect.status !== "lost";
  const found = prospects.filter((prospect) => {
    if (view === "relancer" ? !isDue(prospect) : view && prospect.status !== view) return false;
    return !search || plainText(`${prospect.name} ${prospect.contact} ${prospect.district} ${prospect.phone}`).includes(search);
  });
  const example = `${site.url}/apercu/braise`;

  return (
    <>
      <PageHeader
        title="Prospects"
        description="Les restaurants à convaincre. Le bouton WhatsApp ouvre le message déjà écrit, note la date, et prévoit la relance trois jours plus tard."
        action={
          <a href="/admin/prospects/export" download className={buttonStyles({ variant: "outline" })}>
            Tableur
          </a>
        }
      />
      <Views
        items={[
          { href: "/admin/prospects", label: "Tous", current: view === "", count: prospects.length },
          { href: "/admin/prospects?vue=relancer", label: "À relancer", current: view === "relancer", count: prospects.filter(isDue).length },
          ...PROSPECT_STATUSES.map((status) => ({
            href: `/admin/prospects?vue=${status}`,
            label: PROSPECT_LABELS[status],
            current: view === status,
            count: prospects.filter((prospect) => prospect.status === status).length,
          })),
        ]}
      />
      <form className="mb-6 flex gap-3">
        {view && <input type="hidden" name="vue" value={view} />}
        <Input name="q" defaultValue={first(query.q)} placeholder="Nom, quartier ou numéro" aria-label="Chercher un prospect" />
        <Button type="submit" variant="secondary">
          Chercher
        </Button>
      </form>

      <div className="grid gap-6">
        {found.length === 0 ? (
          <Empty>{prospects.length === 0 ? "Ajoutez un restaurant, ou collez toute une liste ci-dessous." : "Aucun prospect ne correspond."}</Empty>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface-raised">
            {found.slice(0, 200).map((prospect) => (
              <li key={prospect.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{prospect.name}</p>
                    <p className="text-sm text-fg-muted">
                      {[prospect.contact, prospect.district, prospect.phone && formatPhone(prospect.phone)].filter(Boolean).join(" · ")}
                    </p>
                    {prospect.note && <p className="mt-1 text-sm whitespace-pre-line">{prospect.note}</p>}
                    <p className="mt-1 text-xs text-fg-subtle">
                      {prospect.lastContactAt ? `Contacté le ${formatDate(prospect.lastContactAt)}` : "Jamais contacté"}
                      {prospect.nextAt && ` · à relancer le ${formatDate(prospect.nextAt)}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {signedUp.has(prospect.phone) && <Badge tone="success">A créé son compte</Badge>}
                    {isDue(prospect) && <Badge tone="danger">À relancer</Badge>}
                    <Badge tone={TONES[prospect.status]}>{PROSPECT_LABELS[prospect.status]}</Badge>
                    {prospect.phone && <WhatsappButton id={prospect.id} href={whatsappLink(prospect.phone, prospectText(settings.prospectMessage, prospect, example))} />}
                  </div>
                </div>
                <Fold title="Suivre">
                  <QuickForm
                    action={followUp.bind(null, prospect.id)}
                    columns={2}
                    size="sm"
                    variant="outline"
                    submit="Enregistrer"
                    fields={[
                      { name: "status", label: "Où en est-il", kind: "select", value: prospect.status, options: PROSPECT_STATUSES.map((status) => [status, PROSPECT_LABELS[status]] as const) },
                      { name: "nextAt", label: "Le relancer le", kind: "date", value: csvDay(prospect.nextAt), optional: true },
                      { name: "note", label: "Notes", kind: "textarea", value: prospect.note, optional: true, wide: true, rows: 2 },
                    ]}
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link href="/admin/etablissements/nouveau" className={buttonStyles({ variant: "ghost", size: "sm" })}>
                      Préparer son restaurant
                    </Link>
                    <ActionButton variant="ghost" size="sm" action={removeProspect.bind(null, prospect.id)} confirm={`Retirer « ${prospect.name} » de la liste ?`}>
                      Retirer de la liste
                    </ActionButton>
                  </div>
                </Fold>
              </li>
            ))}
          </ul>
        )}

        <Section title="Ajouter un restaurant">
          <QuickForm
            action={addProspect}
            columns={2}
            size="sm"
            submit="Ajouter"
            fields={[
              { name: "name", label: "Nom du restaurant" },
              { name: "phone", label: "Téléphone", kind: "tel", optional: true, placeholder: "07 00 00 00 00" },
              { name: "district", label: "Quartier", optional: true },
              { name: "contact", label: "Personne à contacter", optional: true },
              { name: "note", label: "Notes", kind: "textarea", optional: true, wide: true, rows: 2 },
            ]}
          />
        </Section>

        <Section title="Coller toute une liste" description="Une ligne par restaurant : nom ; quartier ; contact ; numéro. Le numéro se reconnaît où qu'il soit, et un numéro déjà connu n'est pas ajouté deux fois. Une sélection copiée d'un tableur marche aussi.">
          <QuickForm
            action={importProspects}
            size="sm"
            variant="outline"
            submit="Ajouter la liste"
            fields={[{ name: "lines", label: "La liste", kind: "textarea", rows: 6, placeholder: "Chez Ali ; Cocody ; M. Ali ; 07 00 00 00 00" }]}
          />
        </Section>

        <Section title="Le message WhatsApp" description="{nom} devient le nom du contact, ou celui du restaurant. {lien} devient le lien d'un menu d'exemple.">
          <QuickForm
            action={saveProspectMessage}
            size="sm"
            variant="outline"
            submit="Enregistrer le message"
            fields={[{ name: "prospectMessage", label: "Le premier message", kind: "textarea", rows: 5, value: settings.prospectMessage }]}
          />
        </Section>
      </div>
    </>
  );
}
