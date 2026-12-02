import type { Metadata } from "next";
import { addAdminPush, forgetErrors, lockNow, removePush, sendTestEmail, sendTestPush } from "@/app/admin/sante/actions";
import { Empty, Facts, Status } from "@/components/admin/parts";
import { ActionButton } from "@/components/dashboard/controls";
import { PushCard } from "@/components/dashboard/orders/push-card";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { checkHealth } from "@/lib/admin/health";
import { requireAdmin } from "@/lib/auth/admin";
import { listErrors } from "@/lib/db/platform";
import { countDocuments } from "@/lib/db/system";
import { pushPublicKey } from "@/lib/push/notify";
import { LABELS, WATCHED } from "@/lib/security/watch";
import { formatDateTime } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Santé du site" };

/** La version en ligne : le numéro du changement que Vercel a construit. */
function version(): string {
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);
  return commit ? `${commit}${process.env.VERCEL_REGION ? `, serveur ${process.env.VERCEL_REGION}` : ""}` : "Sur cet ordinateur";
}

export default async function HealthPage() {
  await requireAdmin("health");
  const [health, errors, counts] = await Promise.all([checkHealth(), listErrors(), countDocuments(Object.keys(WATCHED))]);
  const key = pushPublicKey();
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);

  return (
    <>
      <PageHeader title="Santé du site" description="Ce qui marche, ce qui manque, et les boutons pour s'en assurer." />
      <div className="grid gap-6">
        <Section title="En un coup d'œil">
          <div className="divide-y divide-line">
            {health.checks.map((check) => (
              <Status key={check.id} name={check.name} light={check.light} text={check.text}>
                {check.id === "email" && (
                  <ActionButton variant="outline" size="sm" action={sendTestEmail}>
                    M&apos;envoyer un e-mail d&apos;essai
                  </ActionButton>
                )}
                {check.id === "push" && key && (
                  <ActionButton variant="outline" size="sm" action={sendTestPush}>
                    Notification d&apos;essai
                  </ActionButton>
                )}
              </Status>
            ))}
          </div>
        </Section>

        {key && (
          <PushCard
            scope="admin"
            publicKey={key}
            add={addAdminPush}
            remove={removePush}
            texts={{
              on: "Ce téléphone reçoit les alertes de l'administration",
              onHint: "Inscriptions, restaurants en ligne, paiements annoncés, demandes d'aide.",
              off: "Recevoir les alertes sur ce téléphone",
              offHint: "Inscriptions, restaurants en ligne, paiements annoncés, demandes d'aide. Même téléphone verrouillé.",
            }}
          />
        )}

        <Section title="Les dernières erreurs" description="Ce que des visiteurs ou le serveur ont rencontré. Les mêmes se comptent ensemble.">
          {errors.length === 0 ? (
            <Empty>Aucune erreur.</Empty>
          ) : (
            <>
              <ul className="divide-y divide-line">
                {errors.map((error) => (
                  <li key={error.id} className="grid gap-1 py-3 first:pt-0">
                    <p className="text-sm font-medium break-words">{error.message}</p>
                    <p className="flex flex-wrap items-center gap-2 text-sm text-fg-muted">
                      <Badge tone={error.side === "server" ? "danger" : "warning"}>{error.side === "server" ? "Serveur" : "Téléphone"}</Badge>
                      {error.path} · {error.count} fois · la dernière le {formatDateTime(error.lastAt)}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="mt-4">
                <ActionButton variant="outline" size="sm" action={forgetErrors}>
                  Vider la liste
                </ActionButton>
              </div>
            </>
          )}
        </Section>

        <Section title="La base" description={`${total} documents. L'offre gratuite de Firebase permet 50 000 lectures et 20 000 écritures par jour, et 1 Go rangé.`}>
          <Facts rows={[...Object.entries(counts).map(([id, count]): [string, React.ReactNode] => [LABELS[id] ?? id, String(count)]), ["Version du site", version()]]} />
        </Section>

        <Section title="Bouton d'urgence" description="Quelque chose efface ou abîme vos données ? Verrouillez la base : plus rien ne s'écrit depuis le site, et les cartes restent visibles. Elle se rouvre depuis votre ordinateur (npm run verrou), jamais d'ici.">
          <ActionButton variant="danger" size="sm" action={lockNow} confirm="Verrouiller la base ? Plus aucune commande ni modification ne sera enregistrée, jusqu'à ce que vous la rouvriez depuis votre ordinateur.">
            Verrouiller la base
          </ActionButton>
        </Section>
      </div>
    </>
  );
}
