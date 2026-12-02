import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { goToStep } from "@/app/app/[estId]/actions";
import { AppearanceEditor } from "@/components/dashboard/appearance-editor";
import { PlanStepForm } from "@/components/dashboard/forms";
import { MenuEditor } from "@/components/dashboard/menu-editor";
import { AccountBar } from "@/components/dashboard/page-header";
import { Steps } from "@/components/dashboard/steps";
import { Button } from "@/components/ui/button";
import { requireAccess } from "@/lib/auth/session";
import { formatDate } from "@/lib/utils/format";
import { catalogOf } from "@/lib/settings/types";
import { getSettings, nextOpening } from "@/lib/settings/load";
import { parseTheme } from "@/lib/theme/schema";
import { getMenu } from "@/lib/db/menu";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = { title: "Créer mon établissement" };

/**
 * Les écrans 2 à 4 de la création guidée (ARCHITECTURE.md §6.1 et §17) :
 * l'apparence, la carte, puis l'offre. Chaque écran enregistre : si le gérant
 * ferme la page, il reprend où il s'était arrêté.
 */
export default async function CreationPage({ params }: PageProps<"/app/[estId]/creation">) {
  const { estId } = await params;
  const { establishment, session } = await requireAccess(estId, "billing.manage");
  if (establishment.subscription !== null) redirect(`/app/${estId}`);

  const settings = await getSettings();
  const catalog = catalogOf(settings);
  const opening = await nextOpening();
  const step = Math.min(4, Math.max(2, establishment.setupStep ?? 2));
  const goTo = {
    2: goToStep.bind(null, estId, 2),
    3: goToStep.bind(null, estId, 3),
    4: goToStep.bind(null, estId, 4),
  };
  const itemWord = establishment.type === "hotel" || establishment.type === "residence" ? "service" : "article";

  return (
    <>
      <AccountBar admin={session.admin} />
      <main className={cn("mx-auto px-5 py-10 sm:px-8", step === 2 ? "max-w-6xl" : "max-w-2xl")}>
        <div className="max-w-2xl">
          <Steps current={step} goTo={goTo} />
        </div>

        {step === 2 && (
          <>
            <h1 className="type-display-3 mt-8">À quoi ressemblera votre page ?</h1>
            <p className="mt-2 mb-9 max-w-xl text-fg-muted">
              Choisissez un modèle et votre couleur. Tout se change plus tard, sans rien perdre.
            </p>
            <AppearanceEditor
              establishmentId={estId}
              type={establishment.type}
              template={establishment.template}
              accentColor={establishment.accentColor}
              theme={parseTheme(establishment.theme)}
              logoUrl={establishment.logoUrl}
              coverUrl={establishment.coverUrl}
              hiddenTemplates={settings.hiddenTemplates}
              submitLabel="Continuer"
              after={goTo[3]}
            />
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="type-display-3 mt-8">Votre carte.</h1>
            <p className="mt-2 mb-9 text-fg-muted">
              Quelques catégories et quelques {itemWord}s suffisent pour commencer : vous compléterez ensuite, photos
              comprises.
            </p>
            <MenuEditor
              establishmentId={estId}
              {...await getMenu(estId)}
              canEdit
              canToggle={false}
              english={establishment.english}
              itemWord={itemWord}
            />
            <form action={goTo[4]} className="mt-9">
              <Button type="submit" size="lg">
                Continuer
              </Button>
            </form>
          </>
        )}

        {step === 4 && (
          <>
            <h1 className="type-display-3 mt-8">Choisissez votre offre.</h1>
            <p className="mt-2 mb-9 text-fg-muted">
              {opening !== null && `Le site ouvre le ${formatDate(opening)} : vos jours gratuits commencent ce jour-là, et pas avant. `}
              Pendant {catalog.trialDays} jours, tout est ouvert et vous ne payez rien, quelle que soit l&apos;offre. Dites-nous
              seulement laquelle vous garderiez ensuite : vous pourrez changer d&apos;avis. Dès que vous validez, votre
              page est en ligne et votre QR Code est prêt.
            </p>
            <PlanStepForm establishmentId={estId} whatsapp={establishment.whatsapp} plans={catalog.plans} trialDays={catalog.trialDays} />
          </>
        )}
      </main>
    </>
  );
}
