import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { PrintButton } from "@/components/ui/print-button";
import { PLANS } from "@/config/plans";
import { site } from "@/config/site";
import { getPaymentById } from "@/lib/db/billing";
import { getSettings } from "@/lib/settings/load";
import { contactOf, METHOD_LABELS } from "@/lib/settings/types";
import { formatDate, formatPrice } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Reçu", robots: { index: false } };

/**
 * Le reçu d'un paiement, à montrer, imprimer ou envoyer par WhatsApp. Son
 * adresse contient un identifiant tiré au hasard : qui ne l'a pas reçue ne peut
 * pas la deviner. Il ne montre ni téléphone, ni adresse e-mail.
 */
export default async function ReceiptPage({ params }: PageProps<"/recu/[id]">) {
  const { id } = await params;
  const payment = await getPaymentById(id);
  if (!payment?.number) notFound();
  const contact = contactOf(await getSettings());
  const rows: [string, string][] = [
    ["Reçu", payment.number],
    ["Date", formatDate(payment.createdAt)],
    ["Établissement", payment.establishmentName],
    ["Offre", `${PLANS[payment.plan].name}, ${payment.months} mois`],
    ...(payment.discount ? ([["Remise", `− ${formatPrice(payment.discount, "FCFA")}`]] as [string, string][]) : []),
    ["Payé par", METHOD_LABELS[payment.method]],
    ...(payment.reference ? ([["Référence", payment.reference]] as [string, string][]) : []),
    ...(payment.until ? ([["Abonnement jusqu'au", formatDate(payment.until)]] as [string, string][]) : []),
  ];

  return (
    <main data-theme="light" className="grid min-h-dvh place-items-center bg-surface-sunken px-5 py-10 print:bg-white print:p-0">
      <div className="w-full max-w-md">
        <article className="rounded-xl border border-line bg-surface-raised p-7 sm:p-9 print:border-0">
          <Logo className="h-7" />
          <h1 className="type-display-3 mt-8">{payment.voidedAt ? "Reçu annulé" : "Paiement reçu"}</h1>
          <p className="mt-2 font-display text-4xl font-bold tabular-nums">{formatPrice(payment.amount, "FCFA")}</p>
          <dl className="mt-7 grid gap-3 border-t border-dashed border-line-strong pt-6 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-5">
                <dt className="text-fg-muted">{label}</dt>
                <dd className="text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-7 border-t border-line pt-5 text-xs text-fg-muted">
            {site.name}, {site.contact.city}. Une question ? WhatsApp {contact.display}.
          </p>
        </article>
        <PrintButton className="mt-5" />
      </div>
    </main>
  );
}
