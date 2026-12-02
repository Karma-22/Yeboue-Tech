import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { closeSessions, deleteAccount, sendCode, setBlocked } from "@/app/admin/comptes/actions";
import { Facts } from "@/components/admin/parts";
import { ActionButton } from "@/components/dashboard/controls";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/admin";
import { ADMIN_ROLE_LABELS, adminCan, roleOfClaims } from "@/lib/auth/admin-roles";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { panelState, STATE_LABELS } from "@/lib/billing/panel";
import { listMembershipsOf } from "@/lib/db/establishments";
import { getUser } from "@/lib/db/users";
import { adminAuth } from "@/lib/firebase/admin";
import { getCatalog } from "@/lib/settings/load";
import { formatDate, formatDateTime } from "@/lib/utils/format";
import { formatPhone, whatsappLink } from "@/lib/utils/phone";

export const metadata: Metadata = { title: "Fiche compte" };

const PROVIDERS: Record<string, string> = { password: "Mot de passe", "google.com": "Google" };
const when = (text: string | undefined | null) => (text ? formatDateTime(Date.parse(text)) : "Jamais");

export default async function AdminAccountPage({ params }: PageProps<"/admin/comptes/[id]">) {
  const { role } = await requireAdmin("accounts.view");
  const { id } = await params;
  const [user, record, catalog] = await Promise.all([getUser(id), adminAuth().getUser(id).catch(() => null), getCatalog()]);
  if (!user && !record) notFound();
  const memberships = user ? await listMembershipsOf(user) : [];
  const adminRole = roleOfClaims(record?.customClaims);
  const name = user ? `${user.firstName} ${user.lastName}`.trim() : (record?.displayName ?? "");
  const email = record?.email ?? user?.email ?? "";
  const providers = record?.providerData.map((provider) => PROVIDERS[provider.providerId] ?? provider.providerId) ?? [];

  return (
    <>
      <PageHeader
        title={name || email}
        action={
          <span className="flex flex-wrap gap-2">
            {adminRole && <Badge tone="solid">{ADMIN_ROLE_LABELS[adminRole]}</Badge>}
            {(user?.blocked || record?.disabled) && <Badge tone="danger">Bloqué</Badge>}
            {record && <Badge tone={record.emailVerified ? "success" : "warning"}>{record.emailVerified ? "Adresse confirmée" : "Adresse pas confirmée"}</Badge>}
          </span>
        }
      />
      <div className="grid gap-6">
        <Section title="Le compte">
          <Facts
            rows={[
              ["E-mail", email],
              ["Téléphone", user?.phone ? formatPhone(user.phone) : "Pas donné"],
              ["Se connecte avec", providers.join(", ") || "—"],
              ["Inscrit le", user ? formatDate(user.createdAt) : when(record?.metadata.creationTime)],
              ["Dernière connexion", when(record?.metadata.lastSignInTime)],
              ["Dernière visite", when(record?.metadata.lastRefreshTime)],
            ]}
          />
          {user?.phone && (
            <a href={whatsappLink(user.phone, "")} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "outline", size: "sm", className: "mt-5" })}>
              <MessageCircle aria-hidden="true" className="size-4" />
              Lui écrire
            </a>
          )}
        </Section>

        <Section title="Ses établissements">
          {memberships.length === 0 ? (
            <p className="text-fg-muted">Aucun pour l&apos;instant.</p>
          ) : (
            <ul className="divide-y divide-line">
              {memberships.map(({ establishment, member }) => (
                <li key={establishment.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <Link href={establishment.test ? `/admin/test/${establishment.id}` : `/admin/etablissements/${establishment.id}`} className="font-semibold underline underline-offset-4">
                    {establishment.name}
                  </Link>
                  <span className="flex items-center gap-3 text-sm">
                    <span className="text-fg-muted">{member ? ROLE_LABELS[member.role] : "—"}</span>
                    <Badge>{establishment.deletedAt ? "Corbeille" : STATE_LABELS[panelState(establishment, catalog).state]}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        {adminCan(role, "accounts.help") && (
          <Section title="Le dépanner" description="Le code part à son adresse. Vous ne le voyez pas, et vous ne voyez jamais son mot de passe.">
            <div className="flex flex-wrap gap-3">
              {record && !record.emailVerified && (
                <ActionButton variant="outline" size="sm" action={sendCode.bind(null, id, "verify")}>
                  Renvoyer le code de confirmation
                </ActionButton>
              )}
              <ActionButton variant="outline" size="sm" action={sendCode.bind(null, id, "reset")}>
                Envoyer un code « mot de passe oublié »
              </ActionButton>
            </div>
          </Section>
        )}

        {adminCan(role, "accounts.edit") &&
          (adminRole ? (
            <p className="rounded-md bg-surface-sunken px-4 py-3 text-sm text-fg-muted">
              C&apos;est un compte d&apos;administration : il se gère depuis la page{" "}
              <Link href="/admin/securite" className="underline underline-offset-4">
                Sécurité
              </Link>
              .
            </p>
          ) : (
            <Section title="Fermer, bloquer, effacer">
              <div className="flex flex-wrap gap-3">
                <ActionButton variant="outline" size="sm" action={closeSessions.bind(null, id)} confirm="Fermer toutes ses connexions ? Il devra se reconnecter.">
                  Fermer ses connexions
                </ActionButton>
                <ActionButton
                  variant={user?.blocked ? "secondary" : "danger"}
                  size="sm"
                  action={setBlocked.bind(null, id, !user?.blocked)}
                  confirm={user?.blocked ? undefined : "Bloquer ce compte ? Il ne pourra plus se connecter. Ses pages restent en ligne."}
                >
                  {user?.blocked ? "Débloquer" : "Bloquer"}
                </ActionButton>
                <a href={`/admin/comptes/${id}/donnees`} download className={buttonStyles({ variant: "ghost", size: "sm" })}>
                  Télécharger ses données
                </a>
                <ActionButton variant="ghost" size="sm" action={deleteAccount.bind(null, id)} confirm="Effacer ce compte pour de bon, à sa demande ? Rien ne pourra revenir.">
                  Effacer le compte
                </ActionButton>
              </div>
              <p className="mt-4 text-sm text-fg-muted">
                La loi ivoirienne sur les données personnelles donne à chacun le droit de recevoir ses données et de les faire effacer : ces deux boutons servent à cela.
              </p>
            </Section>
          ))}
      </div>
    </>
  );
}
