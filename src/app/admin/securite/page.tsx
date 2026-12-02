import type { Metadata } from "next";
import { addTeamMember, closeDevice, dismissTeamMember } from "@/app/admin/securite/actions";
import { QuickForm } from "@/components/admin/quick-form";
import { ActionButton } from "@/components/dashboard/controls";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth/admin";
import { ADMIN_ROLE_HINTS, ADMIN_ROLE_LABELS, TEAM_ROLES } from "@/lib/auth/admin-roles";
import { listDevicesOf, listTeam } from "@/lib/db/team";
import { formatDate, formatDateTime } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Sécurité" };

export default async function SecurityPage() {
  const admin = await requireAdmin("security");
  const [devices, team] = await Promise.all([listDevicesOf(), listTeam()]);
  const nameOf = (userId: string) => (userId === admin.session.userId ? "Vous" : (team.find((member) => member.userId === userId)?.name ?? "Compte inconnu"));

  return (
    <>
      <PageHeader title="Sécurité" description="Qui peut ouvrir l'administration, et depuis quels appareils." />
      <div className="grid gap-6">
        <Section title="Les appareils" description="Chacun a prouvé, par un code reçu par e-mail, qu'il est le vôtre. Il est reconnu 30 jours ; une connexion dure 12 heures. Fermez ceux que vous ne reconnaissez pas, puis changez votre mot de passe.">
          <ul className="divide-y divide-line">
            {devices.map((device) => (
              <li key={device.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <span>
                  <span className="flex items-center gap-2 font-semibold">
                    {device.label}
                    {device.id === admin.deviceId && <Badge tone="success">Celui-ci</Badge>}
                  </span>
                  <span className="text-sm text-fg-muted">
                    {nameOf(device.userId)} · vu le {formatDateTime(device.lastSeenAt)} · reconnu jusqu&apos;au {formatDate(device.expiresAt)}
                  </span>
                </span>
                <ActionButton
                  variant="outline"
                  size="sm"
                  action={closeDevice.bind(null, device.id)}
                  confirm={device.id === admin.deviceId ? "Fermer cet appareil-ci ? Un code vous sera redemandé tout de suite." : undefined}
                >
                  Fermer
                </ActionButton>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Les collaborateurs" description="Chacun n'ouvre que sa partie. Vous seul avez tout : cette marque-là ne se donne que depuis votre ordinateur.">
          {team.length > 0 && (
            <ul className="mb-6 divide-y divide-line">
              {team.map((member) => (
                <li key={member.userId} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
                  <span>
                    <span className="block font-semibold">{member.name || member.email}</span>
                    <span className="text-sm text-fg-muted">
                      {member.email} · {ADMIN_ROLE_LABELS[member.role]} · depuis le {formatDate(member.addedAt)}
                    </span>
                  </span>
                  <ActionButton variant="danger" size="sm" action={dismissTeamMember.bind(null, member.userId)} confirm={`Retirer ${member.name || member.email} ? L'accès s'arrête tout de suite, sur tous ses appareils.`}>
                    Retirer
                  </ActionButton>
                </li>
              ))}
            </ul>
          )}
          <QuickForm
            action={addTeamMember}
            columns={2}
            size="sm"
            variant="outline"
            submit="Ajouter"
            fields={[
              { name: "email", label: "Son adresse e-mail", kind: "email", hint: "La personne doit déjà avoir un compte sur le site." },
              { name: "role", label: "Son rôle", kind: "select", options: TEAM_ROLES.map((role) => [role, ADMIN_ROLE_LABELS[role]] as const) },
            ]}
          />
          <ul className="mt-5 grid gap-1 text-sm text-fg-muted">
            {TEAM_ROLES.map((role) => (
              <li key={role}>
                <strong className="text-fg">{ADMIN_ROLE_LABELS[role]}</strong> : {ADMIN_ROLE_HINTS[role]}
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </>
  );
}
