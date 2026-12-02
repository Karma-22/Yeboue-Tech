import type { Metadata } from "next";
import { AppearanceEditor } from "@/components/dashboard/appearance-editor";
import { PageHeader } from "@/components/dashboard/page-header";
import { requireAccess } from "@/lib/auth/session";
import { panelState } from "@/lib/billing/panel";
import { getSettings } from "@/lib/settings/load";
import { catalogOf } from "@/lib/settings/types";
import { parseTheme } from "@/lib/theme/schema";

export const metadata: Metadata = { title: "Apparence" };

export default async function AppearancePage({ params }: PageProps<"/app/[estId]/apparence">) {
  const { estId } = await params;
  const { establishment } = await requireAccess(estId, "page.edit");
  const settings = await getSettings();
  const { editable } = panelState(establishment, catalogOf(settings));

  return (
    <>
      <PageHeader title="Apparence" description="Le modèle, les couleurs, les polices et les images de votre page. Votre carte, elle, ne bouge pas." />
      {editable ? (
        <AppearanceEditor
          establishmentId={estId}
          type={establishment.type}
          template={establishment.template}
          accentColor={establishment.accentColor}
          theme={parseTheme(establishment.theme)}
          logoUrl={establishment.logoUrl}
          coverUrl={establishment.coverUrl}
          submitLabel="Enregistrer"
          hiddenTemplates={settings.hiddenTemplates}
        />
      ) : (
        <p className="rounded-md bg-surface-sunken px-4 py-3 text-fg-muted">
          L&apos;apparence ne se modifie plus tant que l&apos;abonnement n&apos;est pas renouvelé.
        </p>
      )}
    </>
  );
}
