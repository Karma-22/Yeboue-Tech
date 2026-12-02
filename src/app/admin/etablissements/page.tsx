import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Empty, Views } from "@/components/admin/parts";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { loadRows, now } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/admin";
import { adminCan } from "@/lib/auth/admin-roles";
import { STATE_LABELS } from "@/lib/billing/panel";
import type { SubscriptionState } from "@/lib/billing/subscription";
import { listAdminFiles } from "@/lib/db/platform";
import { TRASH_DAYS } from "@/lib/db/purge";
import { formatDate } from "@/lib/utils/format";
import { plainText } from "@/lib/utils/plain-text";
import { TYPE_LABELS } from "@/templates/types";

export const metadata: Metadata = { title: "Établissements" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const DAY = 24 * 60 * 60 * 1000;

const SORTS = { recent: "Les plus récents", nom: "Par nom", fin: "Fin la plus proche" } as const;

export default async function AdminEstablishmentsPage({ searchParams }: PageProps<"/admin/etablissements">) {
  const { role } = await requireAdmin("establishments.view");
  const query = await searchParams;
  const search = first(query.q).trim();
  const state = first(query.etat) as SubscriptionState | "";
  const tag = first(query.etiquette);
  const sort = first(query.tri) as keyof typeof SORTS | "";
  const trash = first(query.vue) === "corbeille";
  const [rows, files] = await Promise.all([loadRows(), listAdminFiles()]);
  const at = now();
  const tags = [...new Set(Object.values(files).flatMap((file) => file.tags))].sort();
  const endOf = (row: (typeof rows.clients)[number]) => row.establishment.subscription?.periodEndsAt ?? row.establishment.subscription?.trialEndsAt ?? Infinity;

  const found = (trash ? rows.trashed : rows.clients).filter(({ establishment, panel }) => {
    const file = files[establishment.id];
    if (state && panel.state !== state) return false;
    if (tag === "offert" ? !establishment.subscription?.offered : tag === "reprise" ? !file?.handover : tag && !file?.tags.includes(tag)) return false;
    return !search || plainText(`${establishment.name} ${establishment.slug} ${establishment.district} ${establishment.whatsapp}`).includes(plainText(search));
  });
  if (sort === "nom") found.sort((a, b) => a.establishment.name.localeCompare(b.establishment.name, "fr"));
  if (sort === "fin") found.sort((a, b) => endOf(a) - endOf(b));

  return (
    <>
      <PageHeader
        title="Établissements"
        description={`${found.length} affiché${found.length > 1 ? "s" : ""}. Les restaurants de test sont dans « Mode test ».`}
        action={
          <span className="flex flex-wrap gap-2">
            <a href="/admin/etablissements/export" download className={buttonStyles({ variant: "outline" })}>
              Tableur
            </a>
            {adminCan(role, "establishments.create") && (
              <Link href="/admin/etablissements/nouveau" className={buttonStyles()}>
                <Plus aria-hidden="true" className="size-4" />
                Créer pour un client
              </Link>
            )}
          </span>
        }
      />
      <Views
        items={[
          { href: "/admin/etablissements", label: "Tous", current: !trash, count: rows.clients.length },
          { href: "/admin/etablissements?vue=corbeille", label: "Corbeille", current: trash, count: rows.trashed.length },
        ]}
      />
      {!trash && (
        <form className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_11rem_11rem_11rem_auto]">
          <Input name="q" defaultValue={search} placeholder="Nom, adresse, quartier ou numéro" aria-label="Chercher un établissement" />
          <Select name="etat" defaultValue={state} aria-label="État de l'abonnement">
            <option value="">Tous les états</option>
            {(Object.keys(STATE_LABELS) as SubscriptionState[]).map((value) => (
              <option key={value} value={value}>
                {STATE_LABELS[value]}
              </option>
            ))}
          </Select>
          <Select name="etiquette" defaultValue={tag} aria-label="Étiquette">
            <option value="">Toutes étiquettes</option>
            <option value="offert">Offert</option>
            <option value="reprise">À remettre au client</option>
            {tags.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
          <Select name="tri" defaultValue={sort || "recent"} aria-label="Ordre">
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="secondary">
            Filtrer
          </Button>
        </form>
      )}

      {found.length === 0 ? (
        <Empty>{trash ? "La corbeille est vide." : "Aucun établissement ne correspond."}</Empty>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface-raised">
          {found.map(({ establishment, panel }) => {
            const file = files[establishment.id];
            const left = establishment.deletedAt ? Math.max(0, TRASH_DAYS - Math.floor((at - establishment.deletedAt) / DAY)) : 0;
            return (
              <li key={establishment.id}>
                <Link href={`/admin/etablissements/${establishment.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-fg/4">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{establishment.name}</span>
                    <span className="block truncate text-sm text-fg-muted">
                      {TYPE_LABELS[establishment.type].fr} · {establishment.district} · /{establishment.slug} · créé le {formatDate(establishment.createdAt)}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2 text-sm">
                    {file?.handover && <Badge tone="accent">À remettre</Badge>}
                    {establishment.subscription?.offered && <Badge tone="signal">Offert</Badge>}
                    {file?.tags.map((value) => (
                      <Badge key={value}>{value}</Badge>
                    ))}
                    {establishment.deletedAt ? (
                      <Badge tone={left > 0 ? "warning" : "danger"}>{left > 0 ? `Encore ${left} j` : "Peut être effacé"}</Badge>
                    ) : (
                      <Badge tone={panel.state === "active" || panel.state === "trial" ? "success" : panel.state === "none" ? "neutral" : "warning"}>
                        {STATE_LABELS[panel.state]}
                        {(panel.state === "trial" || panel.state === "active") && ` · ${panel.daysLeft} j`}
                      </Badge>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
