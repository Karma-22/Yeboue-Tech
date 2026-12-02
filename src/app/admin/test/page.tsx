import type { Metadata } from "next";
import Link from "next/link";
import { createTest } from "@/app/admin/test/actions";
import { Empty } from "@/components/admin/parts";
import { QuickForm } from "@/components/admin/quick-form";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { PLAN_IDS, PLANS } from "@/config/plans";
import { isLocalSite } from "@/config/site";
import { TEMPLATE_IDS, TEMPLATES } from "@/config/templates";
import { loadRows } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/admin";
import { STATE_LABELS } from "@/lib/billing/panel";
import { ESTABLISHMENT_TYPES } from "@/lib/db/types";
import { formatDate } from "@/lib/utils/format";
import { TYPE_LABELS } from "@/templates/types";

export const metadata: Metadata = { title: "Mode test" };

/** De vrais restaurants pour essayer, sur le vrai site et la vraie base (REPONSES.md O.3). */
export default async function TestPage() {
  await requireAdmin("test");
  const { tests } = await loadRows();
  return (
    <>
      <PageHeader
        title="Mode test"
        description="De vrais restaurants, sur le vrai site : vrais QR Codes, vraies commandes, vrais téléphones. Ils ne comptent jamais dans vos chiffres, et les moteurs de recherche ne les voient pas."
      />
      <div className="grid gap-6">
        {isLocalSite && (
          <p className="rounded-md bg-warning-soft px-4 py-3 text-sm font-medium text-warning-text">
            Vous êtes sur votre ordinateur : un téléphone ne peut pas ouvrir « localhost ». Pour scanner avec de vrais téléphones, utilisez le site en ligne.
          </p>
        )}

        {tests.length === 0 ? (
          <Empty>Aucun restaurant de test. Créez-en un ci-dessous : il est prêt en quelques secondes.</Empty>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {tests.map(({ establishment, panel }) => (
              <li key={establishment.id}>
                <Link href={`/admin/test/${establishment.id}`} className="flex h-full flex-col gap-3 rounded-lg border border-line bg-surface-raised p-5 transition-shadow hover:shadow-md">
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-display text-xl font-bold">{establishment.name}</span>
                    <Badge tone={panel.state === "active" || panel.state === "trial" ? "success" : "warning"}>{STATE_LABELS[panel.state]}</Badge>
                  </span>
                  <span className="text-sm text-fg-muted">
                    {TYPE_LABELS[establishment.type].fr} · modèle {TEMPLATES[establishment.template].name} · {panel.plan?.name}
                  </span>
                  <span className="mt-auto text-sm text-fg-subtle">
                    /{establishment.slug} · créé le {formatDate(establishment.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Section title="Créer un restaurant de test" description="Sa carte d'exemple est déjà remplie, photos comprises. Chaque table a son QR Code.">
          <QuickForm
            action={createTest}
            columns={2}
            submit="Créer le restaurant"
            fields={[
              { name: "name", label: "Nom", value: "Mon essai" },
              { name: "type", label: "Type", kind: "select", options: ESTABLISHMENT_TYPES.map((id) => [id, TYPE_LABELS[id].fr] as const) },
              { name: "template", label: "Modèle", kind: "select", options: TEMPLATE_IDS.map((id) => [id, TEMPLATES[id].name] as const) },
              { name: "plan", label: "Offre", kind: "select", value: "menu_orders", options: PLAN_IDS.map((id) => [id, PLANS[id].name] as const) },
              { name: "room", label: "Tables en salle", kind: "number", value: "8" },
              { name: "terrace", label: "Tables en terrasse", kind: "number", value: "4" },
            ]}
          />
        </Section>
      </div>
    </>
  );
}
