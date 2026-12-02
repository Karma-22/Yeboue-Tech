import { changeOwner, changeSlug, changeSubscription, extendTrial, giveMonths, purge, restore, setOnline, setSuspension, trash } from "@/app/admin/etablissements/actions";
import { ActionButton } from "@/components/dashboard/controls";
import { Section } from "@/components/dashboard/page-header";
import { PLAN_IDS } from "@/config/plans";
import { canPurge, TRASH_DAYS } from "@/lib/db/purge";
import type { Establishment } from "@/lib/db/types";
import type { Catalog } from "@/lib/settings/types";
import { csvDay } from "@/lib/utils/csv";
import { formatDate } from "@/lib/utils/format";
import { Fold } from "./parts";
import { QuickForm } from "./quick-form";

/** L'abonnement d'un établissement, et tout ce que le fondateur peut y changer. */
export function SubscriptionPanel({ establishment, catalog, canEdit }: { establishment: Establishment; catalog: Catalog; canEdit: boolean }) {
  const { id, subscription } = establishment;
  const description = subscription
    ? `Offre ${catalog.plans[subscription.plan].name}. Essai jusqu'au ${formatDate(subscription.trialEndsAt)}${
        subscription.periodEndsAt ? `, période ${subscription.offered ? "offerte" : "payée"} jusqu'au ${formatDate(subscription.periodEndsAt)}` : ", rien de payé pour l'instant"
      }.${subscription.early ? " Inscrit avant l'ouverture : son essai suit la date d'ouverture." : ""}`
    : "La création guidée n'est pas terminée : aucun essai n'a démarré.";

  if (!canEdit) {
    return (
      <Section title="L'abonnement" description={description}>
        <p className="text-sm text-fg-muted">Seul le fondateur modifie un abonnement.</p>
      </Section>
    );
  }
  return (
    <Section title="L'abonnement" description={description}>
      <div className="mb-4 flex flex-wrap gap-3">
        {subscription && subscription.periodEndsAt === null && (
          <ActionButton variant="outline" size="sm" action={extendTrial.bind(null, id, 7)}>
            Offrir 7 jours d&apos;essai de plus
          </ActionButton>
        )}
        <ActionButton variant="outline" size="sm" action={setOnline.bind(null, id, !establishment.published)}>
          {establishment.published ? "Retirer sa page" : "Mettre sa page en ligne"}
        </ActionButton>
        {subscription &&
          (subscription.suspended ? (
            <ActionButton variant="secondary" size="sm" action={setSuspension.bind(null, id, false)}>
              Rétablir l&apos;établissement
            </ActionButton>
          ) : (
            <ActionButton
              variant="danger"
              size="sm"
              action={setSuspension.bind(null, id, true)}
              confirm={`Suspendre « ${establishment.name} » ? Sa page ne sera plus en ligne.`}
            >
              Suspendre
            </ActionButton>
          ))}
      </div>
      {subscription && (
        <Fold title="Changer l'offre ou la date de fin">
          <QuickForm
            action={changeSubscription.bind(null, id)}
            columns={2}
            size="sm"
            submit="Enregistrer"
            fields={[
              { name: "plan", label: "Offre", kind: "select", value: subscription.plan, options: PLAN_IDS.map((value) => [value, catalog.plans[value].name] as const) },
              { name: "endsAt", label: subscription.periodEndsAt === null ? "Fin de l'essai" : "Fin de la période", kind: "date", value: csvDay(subscription.periodEndsAt ?? subscription.trialEndsAt) },
            ]}
          />
        </Fold>
      )}
      <Fold title="Offrir des mois (pilote, partenaire, dédommagement)">
        <QuickForm
          action={giveMonths.bind(null, id)}
          columns={2}
          size="sm"
          submit="Offrir"
          fields={[
            { name: "months", label: "Mois offerts", kind: "number", value: "1" },
            { name: "reason", label: "Pourquoi", placeholder: "Restaurant pilote" },
          ]}
        />
      </Fold>
      <Fold title="Changer l'adresse de sa page">
        <QuickForm
          action={changeSlug.bind(null, id)}
          size="sm"
          submit="Changer l'adresse"
          confirm="Changer l'adresse ? L'ancienne mènera à la nouvelle, et les QR Codes déjà imprimés continueront de marcher."
          fields={[{ name: "slug", label: "Nouvelle adresse", value: establishment.slug, hint: "Lettres sans accent, chiffres et tirets." }]}
        />
      </Fold>
      <Fold title="Changer de propriétaire">
        <QuickForm
          action={changeOwner.bind(null, id)}
          size="sm"
          submit="Donner l'établissement"
          confirm="Donner cet établissement à ce compte ?"
          fields={[
            { name: "email", label: "E-mail du nouveau propriétaire", kind: "email", hint: "Il doit déjà avoir un compte sur le site." },
            { name: "keep", label: "L'ancien propriétaire reste gérant", kind: "checkbox", value: "on" },
          ]}
        />
      </Fold>
    </Section>
  );
}

/** La corbeille : mettre, sortir, et après 30 jours seulement, effacer pour de bon. */
export function TrashPanel({ establishment, at }: { establishment: Establishment; at: number }) {
  const { id, name } = establishment;
  return (
    <Section title="Corbeille" description={`Rien n'est effacé tout de suite : pendant ${TRASH_DAYS} jours, tout peut revenir d'un geste.`}>
      <div className="flex flex-wrap gap-3">
        {establishment.deletedAt ? (
          <>
            <ActionButton variant="secondary" size="sm" action={restore.bind(null, id)}>
              Le sortir de la corbeille
            </ActionButton>
            {canPurge(establishment, at) && (
              <ActionButton variant="danger" size="sm" action={purge.bind(null, id)} confirm={`Effacer « ${name} » pour de bon ? Rien ne pourra revenir.`}>
                Effacer pour de bon
              </ActionButton>
            )}
          </>
        ) : (
          <ActionButton variant="outline" size="sm" action={trash.bind(null, id)} confirm={`Mettre « ${name} » à la corbeille ? Sa page ne sera plus en ligne.`}>
            Mettre à la corbeille
          </ActionButton>
        )}
      </div>
    </Section>
  );
}
