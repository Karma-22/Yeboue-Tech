import type { Metadata } from "next";
import Link from "next/link";
import { Empty } from "@/components/admin/parts";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { requireAdmin } from "@/lib/auth/admin";
import { listUsers } from "@/lib/db/users";
import { formatDate } from "@/lib/utils/format";
import { formatPhone } from "@/lib/utils/phone";
import { plainText } from "@/lib/utils/plain-text";

export const metadata: Metadata = { title: "Comptes" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function AdminAccountsPage({ searchParams }: PageProps<"/admin/comptes">) {
  await requireAdmin("accounts.view");
  const query = await searchParams;
  const search = plainText(first(query.q).trim());
  const digits = search.replace(/\D/g, "");
  const filter = first(query.filtre);
  const users = await listUsers(2000);
  const found = users.filter((user) => {
    if (filter === "sans" && user.establishmentIds.length > 0) return false;
    if (filter === "bloques" && !user.blocked) return false;
    if (!search) return true;
    return plainText(`${user.firstName} ${user.lastName} ${user.email}`).includes(search) || (digits.length >= 4 && user.phone.includes(digits));
  });

  return (
    <>
      <PageHeader title="Comptes" description={`${users.length} compte${users.length > 1 ? "s" : ""}, du plus récent au plus ancien.`} />
      <form className="mb-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_15rem_auto]">
        <Input name="q" defaultValue={first(query.q)} placeholder="Nom, e-mail ou téléphone" aria-label="Chercher un compte" />
        <Select name="filtre" defaultValue={filter} aria-label="Filtre">
          <option value="">Tous les comptes</option>
          <option value="sans">Sans établissement</option>
          <option value="bloques">Bloqués</option>
        </Select>
        <Button type="submit" variant="secondary">
          Filtrer
        </Button>
      </form>
      {found.length === 0 ? (
        <Empty>Aucun compte ne correspond.</Empty>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface-raised">
          {found.slice(0, 200).map((user) => (
            <li key={user.id}>
              <Link href={`/admin/comptes/${user.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-fg/4">
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{`${user.firstName} ${user.lastName}`.trim() || user.email}</span>
                  <span className="block truncate text-sm text-fg-muted">
                    {user.email} · inscrit le {formatDate(user.createdAt)} · {user.establishmentIds.length} établissement
                    {user.establishmentIds.length > 1 ? "s" : ""}
                  </span>
                </span>
                <span className="flex items-center gap-3 text-sm">
                  {user.blocked && <Badge tone="danger">Bloqué</Badge>}
                  {user.phone && <span className="text-fg-muted tabular-nums">{formatPhone(user.phone)}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {found.length > 200 && <p className="mt-4 text-sm text-fg-muted">Les 200 premiers sont affichés : précisez la recherche.</p>}
    </>
  );
}
