import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { enterAs } from "@/app/admin/etablissements/actions";
import { addTestTables, deleteTest, resetTestRestaurant, sendTestOrders, setTestState, setTestTemplate } from "@/app/admin/test/actions";
import { Facts } from "@/components/admin/parts";
import { PhoneFrame } from "@/components/admin/phone-frame";
import { TableCodes } from "@/components/admin/table-codes";
import { TemplateStrip } from "@/components/admin/template-strip";
import { ActionButton } from "@/components/dashboard/controls";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { PLAN_IDS, PLANS } from "@/config/plans";
import { isLocalSite, pagePath, publicUrl } from "@/config/site";
import { requireAdmin } from "@/lib/auth/admin";
import { ROLE_HINTS, ROLE_LABELS } from "@/lib/auth/permissions";
import { panelState, STATE_LABELS } from "@/lib/billing/panel";
import { TEST_STATES } from "@/lib/billing/test-states";
import { getEstablishment } from "@/lib/db/establishments";
import { getStats } from "@/lib/db/orders";
import { getFloor } from "@/lib/db/tables";
import { listOpenTabs } from "@/lib/db/tabs";
import { ROLES } from "@/lib/db/types";
import { getCatalog } from "@/lib/settings/load";
import { formatDate, formatPrice } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Restaurant de test" };

export default async function TestRestaurantPage({ params }: PageProps<"/admin/test/[id]">) {
  await requireAdmin("test");
  const { id } = await params;
  const establishment = await getEstablishment(id);
  if (!establishment?.test) notFound();
  const [floor, stats, tabs, catalog] = await Promise.all([getFloor(id), getStats(id, 1), listOpenTabs(id), getCatalog()]);
  const panel = panelState(establishment, catalog);
  const plan = establishment.subscription?.plan ?? "menu_orders";
  const codes = [
    { id: "general", label: "La carte", url: publicUrl(establishment.slug), path: pagePath(establishment.slug) },
    ...floor.tables.filter((table) => table.code).map((table) => ({ id: table.id, label: table.label, url: publicUrl(establishment.slug, table), path: pagePath(establishment.slug, table) })),
  ];
  const firstTable = codes[1] ?? codes[0];
  const ends = establishment.subscription?.periodEndsAt ?? establishment.subscription?.trialEndsAt;

  return (
    <>
      <PageHeader
        title={establishment.name}
        description={isLocalSite ? "Sur votre ordinateur, les QR Codes mènent à « localhost » : scannez depuis le site en ligne." : "Scannez une table avec un téléphone, ouvrez l'écran du restaurant sur un autre appareil, et commandez."}
        action={<Badge tone={panel.state === "active" || panel.state === "trial" ? "success" : "warning"}>{STATE_LABELS[panel.state]}</Badge>}
      />
      <div className="grid gap-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]">
          <div className="grid content-start gap-6">
            <Section title="Entrer comme" description="Vous voyez exactement ce que voit cette personne. Un bandeau, en haut, vous ramène ici.">
              <ul className="grid gap-3 sm:grid-cols-2">
                {ROLES.map((role) => (
                  <li key={role}>
                    <form action={enterAs.bind(null, id, role)} className="h-full">
                      <button type="submit" className="flex h-full w-full flex-col rounded-md border border-line-strong p-4 text-left transition-colors hover:border-fg hover:bg-fg/4">
                        <span className="font-semibold">{ROLE_LABELS[role]}</span>
                        <span className="text-sm text-fg-muted">{ROLE_HINTS[role]}</span>
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </Section>

            <Section title="Envoyer des commandes" description="Des clients inventés commandent, par le même chemin qu'un vrai téléphone : l'écran du restaurant sonne, les notifications partent.">
              <div className="flex flex-wrap gap-2">
                {[1, 5, 20].map((count) => (
                  <ActionButton key={count} variant={count === 1 ? "primary" : "outline"} size="sm" action={sendTestOrders.bind(null, id, count)}>
                    {count} table{count > 1 ? "s" : ""}
                  </ActionButton>
                ))}
                <a href={`/app/${id}/commandes`} target="_blank" rel="noopener" className={buttonStyles({ variant: "ghost", size: "sm" })}>
                  Ouvrir l&apos;écran des commandes
                </a>
              </div>
            </Section>

            <Section title="Changer la date" description="Pour voir ce que voient le gérant et ses clients à chaque moment de l'abonnement.">
              <div className="flex flex-wrap gap-2">
                {TEST_STATES.map((state) => (
                  <ActionButton key={state.id} variant="outline" size="sm" action={setTestState.bind(null, id, state.id, plan)}>
                    {state.label}
                  </ActionButton>
                ))}
              </div>
              <p className="mt-5 mb-2 text-sm font-semibold">L&apos;offre</p>
              <div className="flex flex-wrap gap-2">
                {PLAN_IDS.map((value) => (
                  <ActionButton key={value} variant={value === plan ? "secondary" : "outline"} size="sm" action={setTestState.bind(null, id, "active", value)}>
                    {PLANS[value].name}, payée
                  </ActionButton>
                ))}
              </div>
            </Section>

            <Section title="Aujourd'hui">
              <Facts
                rows={[
                  ["Scans", String(stats[0].scans)],
                  ["Commandes", String(stats[0].orders)],
                  ["Vendu", formatPrice(stats[0].revenue)],
                  ["Additions ouvertes", String(tabs.filter((tab) => tab.orderedAt !== null).length)],
                  ["Tables", String(floor.tables.length)],
                  ["Fin", ends ? formatDate(ends) : "—"],
                ]}
              />
            </Section>
          </div>

          <Section title="La page">
            <PhoneFrame src={firstTable.path} stamp={String(establishment.updatedAt)} title={`La page de ${establishment.name}`} />
            <p className="mt-3 text-center text-sm text-fg-muted">Ce cadre est un client assis à « {firstTable.label} ». Pour plusieurs personnes, prenez de vrais téléphones.</p>
          </Section>
        </div>

        <Section title="Essayer les modèles" description="Le même restaurant, dans chaque modèle. Le changement est immédiat, sur tous les téléphones qui rechargent la page.">
          <TemplateStrip current={establishment.template} choose={setTestTemplate.bind(null, id)} />
        </Section>

        <Section title="Les QR Codes" description="Touchez un code pour l'afficher en grand, et le scanner à plusieurs.">
          <TableCodes accent={establishment.accentColor} codes={codes} />
          <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
            <Link href={`/app/${id}/planche`} target="_blank" className={buttonStyles({ variant: "outline", size: "sm" })}>
              La planche à imprimer
            </Link>
            <ActionButton variant="outline" size="sm" action={addTestTables.bind(null, id, 5)}>
              Ajouter 5 tables
            </ActionButton>
            <Link href={`/app/${id}/tables`} className={buttonStyles({ variant: "ghost", size: "sm" })}>
              Gérer les zones et les tables
            </Link>
          </div>
        </Section>

        <Section title="Recommencer">
          <div className="flex flex-wrap gap-3">
            <ActionButton variant="outline" size="sm" action={resetTestRestaurant.bind(null, id)} confirm="Vider les commandes, les additions, les avis et les chiffres ? La carte et les tables restent.">
              Remettre à zéro
            </ActionButton>
            <ActionButton variant="danger" size="sm" action={deleteTest.bind(null, id)} confirm={`Effacer « ${establishment.name} » et tout ce qu'il contient ? Ses QR Codes ne marcheront plus.`}>
              Effacer ce restaurant
            </ActionButton>
            <form action={enterAs.bind(null, id, "owner")}>
              <Button type="submit" variant="ghost" size="sm">
                Ouvrir son tableau de bord
              </Button>
            </form>
          </div>
        </Section>
      </div>
    </>
  );
}
