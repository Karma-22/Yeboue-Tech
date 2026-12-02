import { loadRows } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/admin";
import { STATE_LABELS } from "@/lib/billing/panel";
import { listAdminFiles } from "@/lib/db/platform";
import { csvDay, csvResponse } from "@/lib/utils/csv";
import { TYPE_LABELS } from "@/templates/types";

/** La liste des établissements, pour un tableur. */
export async function GET(): Promise<Response> {
  await requireAdmin("establishments.view");
  const [{ clients }, files] = await Promise.all([loadRows(), listAdminFiles()]);
  return csvResponse(
    "etablissements",
    ["Nom", "Type", "Quartier", "Ville", "Adresse de la page", "WhatsApp", "Offre", "État", "Fin", "Offert", "En ligne", "Créé le", "Étiquettes"],
    clients.map(({ establishment, panel }) => [
      establishment.name,
      TYPE_LABELS[establishment.type].fr,
      establishment.district,
      establishment.city,
      establishment.slug,
      establishment.whatsapp,
      panel.plan?.name ?? "",
      STATE_LABELS[panel.state],
      csvDay(establishment.subscription?.periodEndsAt ?? establishment.subscription?.trialEndsAt),
      establishment.subscription?.offered ? "oui" : "",
      establishment.published ? "oui" : "non",
      csvDay(establishment.createdAt),
      files[establishment.id]?.tags.join(", ") ?? "",
    ]),
  );
}
