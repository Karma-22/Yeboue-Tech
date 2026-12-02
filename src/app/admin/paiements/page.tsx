import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { acceptClaim, addPromo, cancelPayment, mailReceipt, rejectClaim, togglePromo } from "@/app/admin/paiements/actions";
import { Empty, Fold } from "@/components/admin/parts";
import { QuickForm } from "@/components/admin/quick-form";
import { ActionButton } from "@/components/dashboard/controls";
import { PageHeader, Section, StatTile } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { PLANS } from "@/config/plans";
import { site } from "@/config/site";
import { loadRows, moneyOf, now } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/admin";
import { adminCan } from "@/lib/auth/admin-roles";
import { reminderLink } from "@/lib/billing/reminder";
import { listPayments } from "@/lib/db/admin";
import { listPendingClaims, listPromos } from "@/lib/db/billing";
import type { Payment } from "@/lib/db/types";
import { METHOD_LABELS } from "@/lib/settings/types";
import { formatDate, formatDateTime, formatPrice } from "@/lib/utils/format";
import { whatsappLink } from "@/lib/utils/phone";

export const metadata: Metadata = { title: "Paiements" };

async function load() {
  const at = now();
  const [payments, claims, promos, rows] = await Promise.all([listPayments(1000), listPendingClaims(), listPromos(), loadRows()]);
  const month = new Date(at).toISOString().slice(0, 7);
  const valid = payments.filter((payment) => !payment.voidedAt);
  const total = (list: Payment[]) => list.reduce((sum, payment) => sum + payment.amount, 0);
  const phones = Object.fromEntries(rows.clients.map(({ establishment }) => [establishment.id, establishment.whatsapp]));
  return {
    at,
    payments,
    claims,
    promos,
    money: moneyOf(rows, at),
    phones,
    all: total(valid),
    thisMonth: total(valid.filter((payment) => new Date(payment.createdAt).toISOString().startsWith(month))),
  };
}

export default async function AdminPaymentsPage() {
  const { role } = await requireAdmin("payments.view");
  const { at, payments, claims, promos, money, phones, all, thisMonth } = await load();
  const canEdit = adminCan(role, "payments.edit");

  return (
    <>
      <PageHeader
        title="Paiements"
        description="Pour enregistrer un paiement reçu, ouvrez la fiche de l'établissement."
        action={
          <a href="/admin/paiements/export" download className={buttonStyles({ variant: "outline" })}>
            Tableur
          </a>
        }
      />
      <div className="grid gap-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile label="Encaissé ce mois-ci" value={formatPrice(thisMonth)} />
          <StatTile label="Attendu chaque mois" value={formatPrice(money.monthly)} hint="Les abonnements payés, au prix d'un mois" />
          <StatTile label="À échéance ce mois-ci" value={String(money.dueThisMonth.length)} />
          <StatTile label="Encaissé depuis le début" value={formatPrice(all)} />
        </div>

        <Section title="À confirmer" description="Les gérants qui ont touché « J'ai payé ». Vérifiez dans votre application de mobile money, puis confirmez : l'abonnement est prolongé, et le reçu part par e-mail.">
          {claims.length === 0 ? (
            <p className="text-fg-muted">Aucun paiement annoncé.</p>
          ) : (
            <ul className="divide-y divide-line">
              {claims.map((claim) => (
                <li key={claim.id} className="grid gap-3 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <span>
                      <Link href={`/admin/etablissements/${claim.establishmentId}`} className="font-semibold underline underline-offset-4">
                        {claim.establishmentName}
                      </Link>
                      <span className="block text-sm text-fg-muted">
                        {PLANS[claim.plan].name}, {claim.months} mois · {METHOD_LABELS[claim.method]} · référence{" "}
                        <strong className="text-fg">{claim.reference}</strong>
                        {claim.promo && ` · code ${claim.promo}`} · {formatDateTime(claim.createdAt)}
                      </span>
                    </span>
                    <span className="font-display text-xl font-bold tabular-nums">{formatPrice(claim.amount)}</span>
                  </div>
                  {canEdit && (
                    <div className="grid gap-2">
                      <div>
                        <ActionButton size="sm" action={acceptClaim.bind(null, claim.id)} confirm={`Avez-vous bien reçu ${formatPrice(claim.amount)} de ${claim.establishmentName} ?`}>
                          L&apos;argent est arrivé
                        </ActionButton>
                      </div>
                      <Fold title="Il n'est pas arrivé">
                        <QuickForm
                          action={rejectClaim.bind(null, claim.id)}
                          size="sm"
                          variant="danger"
                          submit="Refuser"
                          fields={[{ name: "reason", label: "La raison, que le gérant lira", placeholder: "Nous n'avons rien reçu avec cette référence." }]}
                        />
                      </Fold>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="En retard, et bientôt à échéance">
          {money.late.length + money.dueThisMonth.length === 0 ? (
            <p className="text-fg-muted">Personne n&apos;est en retard, et rien n&apos;arrive à échéance ce mois-ci.</p>
          ) : (
            <ul className="divide-y divide-line">
              {[...money.late, ...money.dueThisMonth].map(({ row: { establishment, panel }, end }) => {
                const link = reminderLink(establishment, panel);
                return (
                  <li key={establishment.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <span>
                      <Link href={`/admin/etablissements/${establishment.id}`} className="font-semibold underline underline-offset-4">
                        {establishment.name}
                      </Link>
                      <span className="block text-sm text-fg-muted">
                        {end < at ? "Fini" : "Finit"} le {formatDate(end)} · {panel.plan ? formatPrice(panel.plan.monthlyPrice) : ""} par mois
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      <Badge tone={end < at ? "danger" : "warning"}>{end < at ? "En retard" : "Bientôt"}</Badge>
                      {link && (
                        <a href={link} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                          <MessageCircle aria-hidden="true" className="size-4" />
                          Relancer
                        </a>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Les paiements">
          {payments.length === 0 ? (
            <Empty>Aucun paiement enregistré pour l&apos;instant.</Empty>
          ) : (
            <ul>
              {payments.slice(0, 150).map((payment) => {
                const receipt = `${site.url}/recu/${payment.id}`;
                const phone = phones[payment.establishmentId];
                return (
                  <li key={payment.id}>
                    <Fold
                      title={
                        // La ligne entière est le bouton : le détail s'ouvre dessous.
                        `${payment.establishmentName} · ${formatPrice(payment.amount)}${payment.voidedAt ? " (annulé)" : ""} · ${formatDate(payment.createdAt)}`
                      }
                    >
                      <p className="text-sm text-fg-muted">
                        {PLANS[payment.plan].name}, {payment.months} mois · {METHOD_LABELS[payment.method]}
                        {payment.reference && ` · référence ${payment.reference}`}
                        {payment.number && ` · reçu ${payment.number}`}
                        {payment.until && ` · jusqu'au ${formatDate(payment.until)}`}
                        {payment.discount ? ` · remise ${formatPrice(payment.discount)}` : ""}
                        {payment.promo && ` · code ${payment.promo}`}
                      </p>
                      {payment.voidedAt ? (
                        <p className="mt-2 text-sm font-medium text-danger-text">
                          Annulé le {formatDate(payment.voidedAt)} : {payment.voidReason}
                        </p>
                      ) : (
                        <>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Link href={`/admin/etablissements/${payment.establishmentId}`} className={buttonStyles({ variant: "ghost", size: "sm" })}>
                              Sa fiche
                            </Link>
                            {payment.number && (
                              <>
                                <Link href={`/recu/${payment.id}`} target="_blank" className={buttonStyles({ variant: "outline", size: "sm" })}>
                                  Voir le reçu
                                </Link>
                                {phone && (
                                  <a
                                    href={whatsappLink(phone, `Bonjour, voici votre reçu ${payment.number} de ${formatPrice(payment.amount, "FCFA")} : ${receipt}`)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={buttonStyles({ variant: "outline", size: "sm" })}
                                  >
                                    L&apos;envoyer sur WhatsApp
                                  </a>
                                )}
                                <ActionButton variant="outline" size="sm" action={mailReceipt.bind(null, payment.id)}>
                                  L&apos;envoyer par e-mail
                                </ActionButton>
                              </>
                            )}
                          </div>
                          {canEdit && (
                            <div className="mt-4 max-w-md">
                              <QuickForm
                                action={cancelPayment.bind(null, payment.id)}
                                size="sm"
                                variant="ghost"
                                submit="Annuler ce paiement"
                                confirm="Annuler ce paiement ? La ligne reste, barrée, et l'abonnement revient où il était."
                                fields={[{ name: "reason", label: "Une erreur ? Dites pourquoi vous l'annulez", placeholder: "Saisi deux fois" }]}
                              />
                            </div>
                          )}
                        </>
                      )}
                    </Fold>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Codes promo" description="Le gérant le saisit au moment de payer. La remise s'applique une fois, sur ce paiement-là.">
          {promos.length > 0 && (
            <ul className="mb-6 divide-y divide-line">
              {promos.map((promo) => (
                <li key={promo.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
                  <span>
                    <span className="block font-display font-bold">
                      {promo.id} · −{promo.percent} %
                    </span>
                    <span className="text-sm text-fg-muted">
                      {promo.uses} utilisation{promo.uses > 1 ? "s" : ""} sur {promo.maxUses}
                      {promo.endsAt && ` · jusqu'au ${formatDate(promo.endsAt)}`}
                      {promo.note && ` · ${promo.note}`}
                    </span>
                  </span>
                  {canEdit && (
                    <ActionButton variant="outline" size="sm" action={togglePromo.bind(null, promo.id, !promo.active)}>
                      {promo.active ? "Arrêter" : "Réactiver"}
                    </ActionButton>
                  )}
                </li>
              ))}
            </ul>
          )}
          {canEdit && (
            <QuickForm
              action={addPromo}
              columns={2}
              size="sm"
              variant="outline"
              submit="Créer le code"
              fields={[
                { name: "code", label: "Code", placeholder: "OUVERTURE" },
                { name: "percent", label: "Remise, en %", kind: "number", value: "20" },
                { name: "maxUses", label: "Combien de fois en tout", kind: "number", value: "50" },
                { name: "endsAt", label: "Dernier jour", kind: "date", optional: true },
                { name: "note", label: "Pour vous en souvenir", optional: true, wide: true },
              ]}
            />
          )}
        </Section>
      </div>
    </>
  );
}
