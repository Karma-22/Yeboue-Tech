import type { Metadata } from "next";
import { InformationForm } from "@/components/dashboard/forms";
import { ScheduleForm } from "@/components/dashboard/schedule-form";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { siteHost } from "@/config/site";
import { requireAccess } from "@/lib/auth/session";
import { panelState } from "@/lib/billing/panel";
import { getCatalog } from "@/lib/settings/load";

export const metadata: Metadata = { title: "Informations" };

export default async function InformationPage({ params }: PageProps<"/app/[estId]/informations">) {
  const { estId } = await params;
  const { establishment } = await requireAccess(estId, "page.edit");
  const { editable } = panelState(establishment, await getCatalog());

  return (
    <>
      <PageHeader title="Informations" description="Ce que vos clients lisent en haut et en bas de votre page." />
      <div className="grid gap-6">
        <Section title="Votre établissement">
          {editable ? (
            <InformationForm establishment={establishment} />
          ) : (
            <p className="text-fg-muted">Ces informations ne se modifient plus tant que l&apos;abonnement n&apos;est pas renouvelé.</p>
          )}
        </Section>
        {editable && (
          <Section
            title="Heures de commande"
            description="En dehors de ces heures, votre carte reste visible, mais personne ne peut commander. Votre page les affiche, en français et en anglais."
          >
            <ScheduleForm establishmentId={estId} schedule={establishment.schedule ?? null} />
          </Section>
        )}
        <Section
          title="L'adresse de votre page"
          description="Elle est imprimée dans votre QR Code : elle ne change jamais, même si vous renommez l'établissement."
        >
          <p className="font-display text-lg font-bold">
            {siteHost}/{establishment.slug}
          </p>
        </Section>
      </div>
    </>
  );
}
