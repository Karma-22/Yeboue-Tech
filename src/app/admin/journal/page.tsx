import type { Metadata } from "next";
import Link from "next/link";
import { Empty } from "@/components/admin/parts";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { requireAdmin } from "@/lib/auth/admin";
import { listAdminLogs } from "@/lib/db/admin";
import type { AdminLog } from "@/lib/db/types";
import { formatDateTime } from "@/lib/utils/format";
import { plainText } from "@/lib/utils/plain-text";

export const metadata: Metadata = { title: "Journal" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/** Là où mène une ligne : la fiche de ce qu'elle concerne, si c'est un établissement ou un compte. */
function target(log: AdminLog): string | null {
  if (!/^[\w-]{15,40}$/.test(log.targetId)) return null;
  if (/test/i.test(log.action)) return `/admin/test/${log.targetId}`;
  if (/compte|connexions|code de|appareil|collaborateur/i.test(log.action)) return `/admin/comptes/${log.targetId}`;
  return /annonce|promo|réglage/i.test(log.action) ? null : `/admin/etablissements/${log.targetId}`;
}

/** Tout ce qui a été fait depuis l'administration (ARCHITECTURE.md §12). Rien ne s'y efface. */
export default async function AdminLogPage({ searchParams }: PageProps<"/admin/journal">) {
  await requireAdmin("journal");
  const query = await searchParams;
  const search = plainText(first(query.q).trim());
  const action = first(query.action);
  const logs = await listAdminLogs(1000);
  const actions = [...new Set(logs.map((log) => log.action))].sort((a, b) => a.localeCompare(b, "fr"));
  const found = logs.filter(
    (log) => (!action || log.action === action) && (!search || plainText(`${log.action} ${log.details} ${log.adminName ?? ""} ${log.before ?? ""} ${log.after ?? ""}`).includes(search)),
  );
  return (
    <>
      <PageHeader title="Journal" description="Chaque action faite depuis l'administration, la plus récente en premier. Rien ne s'y efface." />
      <form className="mb-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem_auto]">
        <Input name="q" defaultValue={first(query.q)} placeholder="Chercher un nom, une valeur" aria-label="Chercher dans le journal" />
        <Select name="action" defaultValue={action} aria-label="Type d'action">
          <option value="">Toutes les actions</option>
          {actions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="secondary">
          Filtrer
        </Button>
      </form>
      {found.length === 0 ? (
        <Empty>{logs.length === 0 ? "Rien pour l'instant." : "Aucune ligne ne correspond."}</Empty>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface-raised">
          {found.slice(0, 300).map((log) => {
            const href = target(log);
            return (
              <li key={log.id} className="grid gap-0.5 px-5 py-3.5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
                <span className="text-sm text-fg-muted tabular-nums">{formatDateTime(log.createdAt)}</span>
                <span className="min-w-0">
                  <span className="font-semibold">{log.action}</span>
                  {log.adminName && <span className="text-sm text-fg-muted"> par {log.adminName}</span>}
                  {log.details && (
                    <span className="block break-words">
                      {href ? (
                        <Link href={href} className="underline underline-offset-4">
                          {log.details}
                        </Link>
                      ) : (
                        log.details
                      )}
                    </span>
                  )}
                  {log.before !== undefined && log.after !== undefined && (
                    <span className="mt-1 block text-sm break-words text-fg-muted">
                      <s>{log.before}</s> → <span className="text-fg">{log.after}</span>
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
