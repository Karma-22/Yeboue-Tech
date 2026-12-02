import type { Metadata } from "next";
import { createForClient } from "@/app/admin/etablissements/actions";
import { QuickForm } from "@/components/admin/quick-form";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { PLAN_IDS } from "@/config/plans";
import { TEMPLATE_IDS, TEMPLATES } from "@/config/templates";
import { requireAdmin } from "@/lib/auth/admin";
import { ESTABLISHMENT_TYPES } from "@/lib/db/types";
import { getSettings } from "@/lib/settings/load";
import { catalogOf } from "@/lib/settings/types";
import { formatPrice } from "@/lib/utils/format";
import { TYPE_LABELS } from "@/templates/types";

export const metadata: Metadata = { title: "Créer pour un client" };

/** Préparer un établissement complet chez un client, puis le lui remettre par un lien. */
export default async function NewForClientPage() {
  await requireAdmin("establishments.create");
  const settings = await getSettings();
  const { plans } = catalogOf(settings);
  const templates = TEMPLATE_IDS.filter((id) => !settings.hiddenTemplates.includes(id));
  return (
    <>
      <PageHeader
        title="Créer pour un client"
        description="Vous préparez tout ; il reçoit un lien, crée son compte avec son propre mot de passe, et le restaurant devient le sien. Ses jours gratuits commencent à ce moment-là."
      />
      <Section title="Le restaurant">
        <QuickForm
          action={createForClient}
          columns={2}
          submit="Préparer le restaurant"
          fields={[
            { name: "name", label: "Nom de l'établissement" },
            { name: "type", label: "Type", kind: "select", options: ESTABLISHMENT_TYPES.map((id) => [id, TYPE_LABELS[id].fr] as const) },
            { name: "district", label: "Quartier" },
            { name: "ownerName", label: "Nom du client" },
            { name: "whatsapp", label: "Son numéro WhatsApp", kind: "tel", placeholder: "07 00 00 00 00" },
            { name: "template", label: "Modèle", kind: "select", options: templates.map((id) => [id, `${TEMPLATES[id].name} (${TEMPLATES[id].suits})`] as const) },
            { name: "plan", label: "Offre", kind: "select", value: "menu_orders", options: PLAN_IDS.map((id) => [id, `${plans[id].name}, ${formatPrice(plans[id].monthlyPrice)} par mois`] as const) },
            { name: "tables", label: "Nombre de tables", kind: "number", value: "10", hint: "Chacune reçoit son QR Code. 0 pour n'en créer aucune." },
            { name: "sample", label: "Remplir avec une carte d'exemple", kind: "checkbox", value: "on", hint: "Vous la corrigez ensuite depuis son tableau de bord.", wide: true },
          ]}
        />
      </Section>
    </>
  );
}
