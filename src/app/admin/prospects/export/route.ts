import { requireAdmin } from "@/lib/auth/admin";
import { listProspects, PROSPECT_LABELS } from "@/lib/db/crm";
import { csvDay, csvResponse } from "@/lib/utils/csv";

/** La liste des prospects, pour un tableur. */
export async function GET(): Promise<Response> {
  await requireAdmin("prospects");
  const prospects = await listProspects(10_000);
  return csvResponse(
    "prospects",
    ["Nom", "Contact", "Quartier", "Téléphone", "État", "Contacté le", "À relancer le", "Notes", "Ajouté le"],
    prospects.map((prospect) => [
      prospect.name,
      prospect.contact,
      prospect.district,
      prospect.phone,
      PROSPECT_LABELS[prospect.status],
      csvDay(prospect.lastContactAt),
      csvDay(prospect.nextAt),
      prospect.note,
      csvDay(prospect.createdAt),
    ]),
  );
}
