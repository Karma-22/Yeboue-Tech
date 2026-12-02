import type { Metadata } from "next";
import Link from "next/link";
import {
  BookText,
  ChartColumn,
  CreditCard,
  FlaskConical,
  HeartPulse,
  LayoutDashboard,
  LayoutTemplate,
  MessagesSquare,
  Settings,
  ShieldCheck,
  Store,
  UserRoundSearch,
  Users,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { PanelNav, type PanelNavItem } from "@/components/dashboard/panel-nav";
import { requireAdmin } from "@/lib/auth/admin";
import { ADMIN_ROLE_LABELS, adminCan, type AdminRight } from "@/lib/auth/admin-roles";
import { listPendingClaims } from "@/lib/db/billing";
import { listOpenHelp } from "@/lib/db/crm";

export const metadata: Metadata = { title: "Administration", robots: { index: false } };

const ITEMS: (PanelNavItem & { needs: AdminRight })[] = [
  { path: "", label: "Aujourd'hui", icon: <LayoutDashboard aria-hidden="true" />, needs: "home" },
  { path: "/test", label: "Mode test", icon: <FlaskConical aria-hidden="true" />, needs: "test" },
  { path: "/etablissements", label: "Établissements", icon: <Store aria-hidden="true" />, needs: "establishments.view" },
  { path: "/comptes", label: "Comptes", icon: <Users aria-hidden="true" />, needs: "accounts.view" },
  { path: "/paiements", label: "Paiements", icon: <CreditCard aria-hidden="true" />, needs: "payments.view" },
  { path: "/prospects", label: "Prospects", icon: <UserRoundSearch aria-hidden="true" />, needs: "prospects" },
  { path: "/messages", label: "Messages", icon: <MessagesSquare aria-hidden="true" />, needs: "messages" },
  { path: "/statistiques", label: "Statistiques", icon: <ChartColumn aria-hidden="true" />, needs: "stats" },
  { path: "/modeles", label: "Modèles", icon: <LayoutTemplate aria-hidden="true" />, needs: "templates" },
  { path: "/reglages", label: "Réglages", icon: <Settings aria-hidden="true" />, needs: "settings" },
  { path: "/sante", label: "Santé du site", icon: <HeartPulse aria-hidden="true" />, needs: "health" },
  { path: "/journal", label: "Journal", icon: <BookText aria-hidden="true" />, needs: "journal" },
  { path: "/securite", label: "Sécurité", icon: <ShieldCheck aria-hidden="true" />, needs: "security" },
];

/**
 * Le cadre de l'administration (ARCHITECTURE.md §3.2). Il ne protège rien à lui
 * seul : chaque page contrôle elle-même qui la demande (pages.test.ts).
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const { role } = await requireAdmin("home");
  const [claims, help] = await Promise.all([
    adminCan(role, "payments.view") ? listPendingClaims() : [],
    adminCan(role, "messages") ? listOpenHelp() : [],
  ]);
  const waiting: Record<string, number> = { "/paiements": claims.length, "/messages": help.length };
  const items = ITEMS.filter((item) => adminCan(role, item.needs)).map(({ path, label, icon }) => ({ path, label, icon, count: waiting[path] }));

  return (
    <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 z-30 flex flex-col border-b border-line bg-surface-raised lg:h-dvh lg:overflow-y-auto lg:border-r lg:border-b-0 lg:p-4">
        <div className="flex items-center gap-3 px-4 py-3 lg:px-2 lg:pb-5">
          <LogoMark className="size-9 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-display leading-tight font-bold">Administration</p>
            <p className="text-xs text-fg-muted">{ADMIN_ROLE_LABELS[role]}</p>
          </div>
          <Link href="/app" className="flex h-9 items-center rounded-sm border border-line-strong px-3 text-sm font-semibold lg:hidden">
            Quitter
          </Link>
        </div>
        <PanelNav base="/admin" items={items} />
        <div className="mt-auto hidden border-t border-line pt-3 lg:block">
          <Link href="/app" className="flex h-10 items-center rounded-md px-3 text-sm font-semibold text-fg-muted hover:bg-fg/7 hover:text-fg">
            Retour au tableau de bord
          </Link>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-5xl min-w-0 px-5 py-8 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}
