import { PLANS } from "@/config/plans";
import { requireAdmin } from "@/lib/auth/admin";
import { listPayments } from "@/lib/db/admin";
import { METHOD_LABELS } from "@/lib/settings/types";
import { csvDay, csvResponse } from "@/lib/utils/csv";

/** Le livre des paiements, pour un tableur ou un comptable. */
export async function GET(): Promise<Response> {
  await requireAdmin("payments.view");
  const payments = await listPayments(10_000);
  return csvResponse(
    "paiements",
    ["Date", "Reçu", "Établissement", "Offre", "Mois", "Prix", "Remise", "Montant", "Moyen", "Référence", "Code promo", "Jusqu'au", "Annulé le", "Raison"],
    payments.map((payment) => [
      csvDay(payment.createdAt),
      payment.number ?? "",
      payment.establishmentName,
      PLANS[payment.plan].name,
      payment.months,
      payment.listPrice ?? payment.amount,
      payment.discount ?? 0,
      payment.amount,
      METHOD_LABELS[payment.method],
      payment.reference,
      payment.promo ?? "",
      csvDay(payment.until),
      csvDay(payment.voidedAt),
      payment.voidReason ?? "",
    ]),
  );
}
