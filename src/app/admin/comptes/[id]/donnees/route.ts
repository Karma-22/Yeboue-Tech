import { trace } from "@/lib/admin/log";
import { requireAdmin } from "@/lib/auth/admin";
import { listPaymentsOf } from "@/lib/db/admin";
import { listHelpOf } from "@/lib/db/crm";
import { listMembershipsOf } from "@/lib/db/establishments";
import { getUser } from "@/lib/db/users";
import { adminAuth } from "@/lib/firebase/admin";

/** Tout ce que la plateforme garde sur une personne, à lui remettre si elle le demande. */
export async function GET(_request: Request, { params }: RouteContext<"/admin/comptes/[id]/donnees">): Promise<Response> {
  const admin = await requireAdmin("accounts.edit");
  const { id } = await params;
  const [user, record] = await Promise.all([getUser(id), adminAuth().getUser(id).catch(() => null)]);
  if (!user && !record) return new Response(null, { status: 404 });
  const memberships = user ? await listMembershipsOf(user) : [];
  const owned = await Promise.all(
    memberships
      .filter(({ member }) => member?.role === "owner")
      .map(async ({ establishment }) => ({
        etablissement: establishment,
        paiements: await listPaymentsOf(establishment.id),
        demandesAide: (await listHelpOf(establishment.id)).filter((request) => request.userId === id),
      })),
  );
  const data = {
    compte: record
      ? { email: record.email, adresseConfirmee: record.emailVerified, nom: record.displayName, inscription: record.metadata.creationTime, derniereConnexion: record.metadata.lastSignInTime }
      : null,
    profil: user,
    equipes: memberships.filter(({ member }) => member?.role !== "owner").map(({ establishment, member }) => ({ etablissement: establishment.name, role: member?.role })),
    etablissements: owned,
  };
  await trace(admin, { action: "Données d'un compte téléchargées", targetId: id, details: record?.email ?? id });
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="donnees-${id}.json"`, "Cache-Control": "no-store" },
  });
}
