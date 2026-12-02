import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { cancelHandover, enterAs, openDashboard, renewHandover, saveFile } from "@/app/admin/etablissements/actions";
import { SubscriptionPanel, TrashPanel } from "@/components/admin/establishment-panels";
import { Facts } from "@/components/admin/parts";
import { PaymentForm } from "@/components/admin/payment-form";
import { PhoneFrame } from "@/components/admin/phone-frame";
import { QuickForm } from "@/components/admin/quick-form";
import { ActionButton, CopyButton } from "@/components/dashboard/controls";
import { PageHeader, Section, StatTile } from "@/components/dashboard/page-header";
import { QrDownloads, QrImage } from "@/components/dashboard/qr-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { PLANS } from "@/config/plans";
import { publicUrl, site } from "@/config/site";
import { TEMPLATES } from "@/config/templates";
import { now } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/admin";
import { adminCan, type AdminRight } from "@/lib/auth/admin-roles";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { panelState, STATE_LABELS } from "@/lib/billing/panel";
import { reminderLink } from "@/lib/billing/reminder";
import { listPaymentsOf } from "@/lib/db/admin";
import { listClaimsOf } from "@/lib/db/billing";
import { listHelpOf } from "@/lib/db/crm";
import { getEstablishment, listMembers } from "@/lib/db/establishments";
import { getMenu } from "@/lib/db/menu";
import { getStats } from "@/lib/db/orders";
import { activityOf, getAdminFile } from "@/lib/db/platform";
import { getFloor } from "@/lib/db/tables";
import { ROLES } from "@/lib/db/types";
import { getUser } from "@/lib/db/users";
import { getCatalog } from "@/lib/settings/load";
import { METHOD_LABELS } from "@/lib/settings/types";
import { formatDate, formatDateTime, formatPrice } from "@/lib/utils/format";
import { formatPhone, whatsappLink } from "@/lib/utils/phone";
import { TYPE_LABELS } from "@/templates/types";

export const metadata: Metadata = { title: "Fiche établissement" };

async function load(id: string) {
  const establishment = await getEstablishment(id);
  if (!establishment) return null;
  const [owner, members, payments, claims, help, menu, floor, stats, activity, file, catalog] = await Promise.all([
    getUser(establishment.ownerId),
    listMembers(id),
    listPaymentsOf(id),
    listClaimsOf(id),
    listHelpOf(id),
    getMenu(id),
    getFloor(id),
    getStats(id, 30),
    activityOf(id),
    getAdminFile(id),
    getCatalog(),
  ]);
  return { establishment, owner, members, payments, claims, help, menu, floor, stats, activity, file, catalog, at: now() };
}

export default async function AdminEstablishmentPage({ params }: PageProps<"/admin/etablissements/[id]">) {
  const { role } = await requireAdmin("establishments.view");
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  const { establishment, owner, members, payments, claims, help, menu, floor, stats, activity, file, catalog, at } = data;
  const can = (right: AdminRight) => adminCan(role, right);
  const panel = panelState(establishment, catalog);
  const { subscription } = establishment;
  const reminder = reminderLink(establishment, panel);
  const bare = floor.tables.filter((table) => !table.code).length;
  const sum = (key: "scans" | "orders" | "revenue") => stats.reduce((total, day) => total + day[key], 0);
  const url = publicUrl(establishment.slug);
  const handoverUrl = file.handover ? `${site.url}/invitation/${file.handover.code}` : "";
  const handoverText = file.handover
    ? `Bonjour ${file.handover.name}, la page de « ${establishment.name} » est prête : ${url}\nPour qu'elle devienne la vôtre, ouvrez ce lien et créez votre compte : ${handoverUrl}`
    : "";
  const facts: [string, React.ReactNode][] = [
    ["Type", TYPE_LABELS[establishment.type].fr],
    ["Quartier", `${establishment.district}, ${establishment.city}`],
    [
      "Page",
      <a key="page" href={`/${establishment.slug}`} target="_blank" rel="noopener" className="underline underline-offset-4">
        /{establishment.slug}
      </a>,
    ],
    ["Modèle", TEMPLATES[establishment.template].name],
    ["Carte", `${menu.items.length} articles, ${menu.items.filter((item) => item.photo).length} avec photo`],
    ["Tables", `${floor.tables.length}${bare > 0 ? `, dont ${bare} sans code` : ""}`],
    ["En ligne", establishment.published ? "Oui" : "Non"],
    ["Création", establishment.setupStep === null ? "Terminée" : `Arrêtée à l'étape ${establishment.setupStep} sur 4`],
    ["Dernier jour d'activité", activity.lastDay ? activity.lastDay.split("-").reverse().join("/") : activity.firstDay ? "Plus de 15 jours" : "Jamais"],
    ["Dernière commande", activity.lastOrderAt ? formatDateTime(activity.lastOrderAt) : "Aucune"],
    ["Créé le", formatDate(establishment.createdAt)],
  ];
  const pending = claims.filter((claim) => claim.status === "pending").length;
  const paid = payments.filter((payment) => !payment.voidedAt).reduce((total, payment) => total + payment.amount, 0);

  return (
    <>
      <PageHeader
        title={establishment.name}
        description={establishment.deletedAt ? `À la corbeille depuis le ${formatDate(establishment.deletedAt)}. Sa page est hors ligne.` : undefined}
        action={
          <span className="flex flex-wrap gap-2">
            {establishment.test && <Badge tone="signal">Test</Badge>}
            {subscription?.offered && <Badge tone="signal">Offert</Badge>}
            <Badge tone={panel.state === "active" || panel.state === "trial" ? "success" : "warning"}>{STATE_LABELS[panel.state]}</Badge>
          </span>
        }
      />
      <div className="grid gap-6">
        {file.handover && (
          <Section
            title="À remettre au client"
            description={`Préparé pour ${file.handover.name}. Le lien est valable 30 jours, et ne sert qu'une fois : le restaurant devient alors le sien.`}
          >
            <p className="rounded-md bg-surface-sunken px-4 py-3 text-sm break-all">{handoverUrl}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={whatsappLink(file.handover.phone, handoverText)} target="_blank" rel="noopener noreferrer" className={buttonStyles({ size: "sm" })}>
                <MessageCircle aria-hidden="true" className="size-4" />
                L&apos;envoyer sur WhatsApp
              </a>
              <CopyButton text={handoverUrl} label="Copier le lien" />
              {can("establishments.create") && (
                <>
                  <ActionButton variant="outline" size="sm" action={renewHandover.bind(null, id)} confirm="Refaire le lien ? L'ancien ne marchera plus.">
                    Refaire le lien
                  </ActionButton>
                  <ActionButton variant="ghost" size="sm" action={cancelHandover.bind(null, id)} confirm="Annuler la reprise ? Le restaurant reste à vous.">
                    Annuler la reprise
                  </ActionButton>
                </>
              )}
            </div>
          </Section>
        )}

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile label="Scans, 30 jours" value={String(sum("scans"))} />
          <StatTile label="Commandes, 30 jours" value={String(sum("orders"))} />
          <StatTile label="Vendu par le menu, 30 jours" value={formatPrice(sum("revenue"))} />
          {can("payments.view") && <StatTile label="Payé en tout" value={formatPrice(paid)} hint={pending > 0 ? `${pending} paiement à confirmer` : undefined} />}
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
          <div className="grid content-start gap-6">
            <Section title="L'établissement">
              <Facts rows={facts} />
              {can("establishments.open") && (
                <>
                  <form action={openDashboard.bind(null, id)} className="mt-5">
                    <Button type="submit" variant="secondary" size="sm">
                      Ouvrir son tableau de bord
                    </Button>
                  </form>
                  <p className="mt-4 text-sm text-fg-muted">Ou le voir comme un membre de son équipe :</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ROLES.map((value) => (
                      <form key={value} action={enterAs.bind(null, id, value)}>
                        <Button type="submit" variant="outline" size="sm">
                          {ROLE_LABELS[value]}
                        </Button>
                      </form>
                    ))}
                  </div>
                </>
              )}
            </Section>

            <Section title="Le propriétaire">
              {owner ? (
                <div className="grid gap-1 text-sm">
                  <p className="text-base font-semibold">
                    {can("accounts.view") ? (
                      <Link href={`/admin/comptes/${owner.id}`} className="underline underline-offset-4">
                        {owner.firstName} {owner.lastName}
                      </Link>
                    ) : (
                      `${owner.firstName} ${owner.lastName}`
                    )}
                  </p>
                  <p className="text-fg-muted">{owner.email}</p>
                  <p className="text-fg-muted">{owner.phone && formatPhone(owner.phone)}</p>
                </div>
              ) : (
                <p className="text-fg-muted">Compte introuvable.</p>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                {establishment.whatsapp && (
                  <a href={whatsappLink(establishment.whatsapp, "")} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "outline", size: "sm" })}>
                    <MessageCircle aria-hidden="true" className="size-4" />
                    Lui écrire
                  </a>
                )}
                {reminder && (
                  <a href={reminder} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                    Envoyer le rappel d&apos;échéance
                  </a>
                )}
              </div>
              {members.length > 1 && (
                <ul className="mt-5 grid gap-1 border-t border-line pt-4 text-sm">
                  {members.map((member) => (
                    <li key={member.userId} className="flex justify-between gap-4">
                      <span className="min-w-0 truncate">{member.name || member.email}</span>
                      <span className="text-fg-muted">{ROLE_LABELS[member.role]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>

          <Section title="Sa page">
            <PhoneFrame src={`/${establishment.slug}`} stamp={String(establishment.updatedAt)} title={`La page de ${establishment.name}`} />
            <div className="mt-5 grid justify-items-center gap-3 border-t border-line pt-5">
              <QrImage url={url} accent={establishment.accentColor} className="w-40" />
              <QrDownloads url={url} accent={establishment.accentColor} filename={`qr-${establishment.slug}`} />
              {can("establishments.open") && floor.tables.length > 0 && (
                <Link href={`/app/${id}/planche`} className="text-sm font-semibold underline underline-offset-4">
                  La planche de ses {floor.tables.length} tables
                </Link>
              )}
            </div>
          </Section>
        </div>

        <SubscriptionPanel establishment={establishment} catalog={catalog} canEdit={can("establishments.edit")} />

        {can("payments.edit") && (
          <Section title="Enregistrer un paiement" description="Dès l'enregistrement, l'abonnement est prolongé, un reçu est prêt, et tout repart.">
            <PaymentForm establishmentId={id} plan={subscription?.plan ?? "menu_orders"} catalog={catalog} />
          </Section>
        )}

        {can("payments.view") && (
          <Section title="Ses paiements">
            {payments.length === 0 ? (
              <p className="text-fg-muted">Aucun paiement enregistré.</p>
            ) : (
              <ul className="divide-y divide-line">
                {payments.map((payment) => (
                  <li key={payment.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <span>
                      <span className="block font-semibold">
                        {PLANS[payment.plan].name} · {payment.months} mois
                      </span>
                      <span className="text-sm text-fg-muted">
                        {formatDate(payment.createdAt)} · {METHOD_LABELS[payment.method]}
                        {payment.reference && ` · ${payment.reference}`}
                        {payment.number && (
                          <>
                            {" · "}
                            <Link href={`/recu/${payment.id}`} className="underline underline-offset-4">
                              {payment.number}
                            </Link>
                          </>
                        )}
                        {payment.voidedAt && ` · annulé : ${payment.voidReason}`}
                      </span>
                    </span>
                    <span className={payment.voidedAt ? "text-fg-subtle tabular-nums line-through" : "font-semibold tabular-nums"}>{formatPrice(payment.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}

        <Section title="Notes et étiquettes" description="Pour vous seulement : le gérant ne les voit jamais.">
          <QuickForm
            action={saveFile.bind(null, id)}
            size="sm"
            variant="outline"
            submit="Enregistrer"
            fields={[
              { name: "tags", label: "Étiquettes", value: file.tags.join(", "), placeholder: "pilote, cocody", hint: "Séparées par des virgules. Elles servent à filtrer la liste.", optional: true },
              { name: "note", label: "Notes", kind: "textarea", value: file.note, optional: true },
            ]}
          />
          {help.length > 0 && (
            <p className="mt-4 text-sm text-fg-muted">
              Demandes d&apos;aide : {help.length}, dont {help.filter((request) => request.status === "open").length} sans réponse.{" "}
              {can("messages") && (
                <Link href="/admin/messages" className="underline underline-offset-4">
                  Voir les messages
                </Link>
              )}
            </p>
          )}
        </Section>

        {can("establishments.delete") && !establishment.test && <TrashPanel establishment={establishment} at={at} />}
      </div>
    </>
  );
}
