import type { Metadata } from "next";
import Link from "next/link";
import { ClaimForm } from "@/components/dashboard/claim-form";
import { PlanSwitcher } from "@/components/dashboard/controls";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { whatsappUrl } from "@/config/site";
import { requireAccess } from "@/lib/auth/session";
import { panelState, STATE_LABELS } from "@/lib/billing/panel";
import { listPaymentsOf } from "@/lib/db/admin";
import { listClaimsOf } from "@/lib/db/billing";
import { getSettings, nextOpening } from "@/lib/settings/load";
import { catalogOf, contactOf, METHOD_LABELS, PAY_METHODS } from "@/lib/settings/types";
import { formatDate, formatPrice } from "@/lib/utils/format";
import { formatPhone } from "@/lib/utils/phone";

export const metadata: Metadata = { title: "Abonnement" };

export default async function SubscriptionPage({ params }: PageProps<"/app/[estId]/abonnement">) {
  const { estId } = await params;
  const { establishment } = await requireAccess(estId, "billing.manage");
  const [settings, opening, payments, claims] = await Promise.all([getSettings(), nextOpening(), listPaymentsOf(estId), listClaimsOf(estId)]);
  const catalog = catalogOf(settings);
  const contact = contactOf(settings);
  const panel = panelState(establishment, catalog);
  const subscription = establishment.subscription!;
  const plan = catalog.plans[subscription.plan];
  const end = subscription.periodEndsAt ?? subscription.trialEndsAt;
  const trial = panel.state === "trial";
  const payTo = PAY_METHODS.filter((method) => settings.payTo[method]).map((method) => ({ method, number: formatPhone(settings.payTo[method]) }));
  const pending = claims.filter((claim) => claim.status === "pending");
  const refused = claims.find((claim) => claim.status === "refused");

  const summary =
    panel.state === "trial"
      ? `Votre essai gratuit ${opening !== null && subscription.early ? `commence le ${formatDate(opening)} et ` : ""}se termine le ${formatDate(end)} : encore ${panel.daysLeft} jour${panel.daysLeft > 1 ? "s" : ""}.`
      : panel.state === "active"
        ? `Votre abonnement court jusqu'au ${formatDate(end)}.`
        : panel.state === "suspended"
          ? "Votre établissement est suspendu. Écrivez-nous pour le rétablir."
          : `Votre abonnement a pris fin le ${formatDate(end)}. Un paiement remet tout en marche aussitôt.`;

  return (
    <>
      <PageHeader title="Abonnement" action={<Badge tone={trial || panel.state === "active" ? "success" : "warning"}>{STATE_LABELS[panel.state]}</Badge>} />
      <div className="grid gap-6">
        {pending.length > 0 && (
          <Section title="Paiement en attente" description="Nous vérifions qu'il est bien arrivé. Votre abonnement est prolongé dès que c'est fait.">
            <ul className="divide-y divide-line">
              {pending.map((claim) => (
                <li key={claim.id} className="flex flex-wrap justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <span>
                    {catalog.plans[claim.plan].name}, {claim.months} mois · {METHOD_LABELS[claim.method]} · {claim.reference}
                  </span>
                  <span className="font-semibold tabular-nums">{formatPrice(claim.amount)}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}
        {pending.length === 0 && refused && refused === claims[0] && (
          <p role="status" className="rounded-md bg-danger-soft px-4 py-3 text-sm font-medium text-danger-text">
            Le paiement annoncé le {formatDate(refused.createdAt)} n&apos;a pas été confirmé : {refused.reason}
          </p>
        )}

        <Section title={`Offre ${plan.name}`} description={summary}>
          <PlanSwitcher establishmentId={estId} plan={subscription.plan} plans={catalog.plans} locked={!trial} />
          <p className="mt-3 text-sm text-fg-muted">
            {trial
              ? "Pendant l'essai, tout est ouvert, quelle que soit l'offre. Choisissez celle que vous garderez ensuite : vous en changez d'un geste, autant de fois que vous voulez."
              : "Pour changer d'offre, choisissez-la au moment de votre prochain paiement."}
          </p>
        </Section>

        <Section title="Payer" description="Par mobile money. Envoyez la somme, puis dites-le-nous ici : nous confirmons dans la journée.">
          {payTo.length > 0 ? (
            <ClaimForm establishmentId={estId} plan={subscription.plan} catalog={catalog} payTo={payTo} motive={establishment.slug} />
          ) : (
            <a href={whatsappUrl(`Bonjour, je veux payer l'abonnement de « ${establishment.name} ».`, contact.whatsapp)} className="font-semibold underline underline-offset-4">
              Écrivez-nous sur WhatsApp au {contact.display}
            </a>
          )}
        </Section>

        <Section title="Vos paiements">
          {payments.length === 0 ? (
            <p className="text-fg-muted">Aucun paiement enregistré pour l&apos;instant.</p>
          ) : (
            <ul className="divide-y divide-line">
              {payments.map((payment) => (
                <li key={payment.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <span>
                    <span className="block font-semibold">
                      {catalog.plans[payment.plan].name} · {payment.months} mois
                    </span>
                    <span className="text-sm text-fg-muted">
                      {formatDate(payment.createdAt)} · {METHOD_LABELS[payment.method]}
                      {payment.number && !payment.voidedAt && (
                        <>
                          {" · "}
                          <Link href={`/recu/${payment.id}`} className="underline underline-offset-4">
                            Reçu {payment.number}
                          </Link>
                        </>
                      )}
                      {payment.voidedAt && " · annulé"}
                    </span>
                  </span>
                  <span className={payment.voidedAt ? "text-fg-subtle tabular-nums line-through" : "font-display font-bold tabular-nums"}>
                    {formatPrice(payment.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
