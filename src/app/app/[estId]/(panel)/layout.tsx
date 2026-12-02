import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BellRing,
  BookOpenText,
  ChartColumn,
  CreditCard,
  ExternalLink,
  House,
  LifeBuoy,
  LogOut,
  Palette,
  QrCode,
  Store,
  UserRound,
  Users,
} from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { stopViewAs } from "@/app/app/view-as";
import { LogoMark } from "@/components/brand/logo";
import { PanelNav, type PanelNavItem } from "@/components/dashboard/panel-nav";
import { site } from "@/config/site";
import { can, ROLE_LABELS, type Action } from "@/lib/auth/permissions";
import { requireAccess, viewedRole } from "@/lib/auth/session";
import { currentAnnouncements } from "@/lib/admin/announcements";
import { panelState, type PanelState } from "@/lib/billing/panel";
import type { Establishment, Role } from "@/lib/db/types";
import { getSettings } from "@/lib/settings/load";
import { catalogOf, contactOf } from "@/lib/settings/types";
import { cn } from "@/lib/utils/cn";

/*
 * Le tableau de bord peut s'ajouter à l'écran d'accueil, comme une application :
 * sur iPhone, c'est la condition pour recevoir les notifications. Les pages des
 * restaurants, elles, n'y invitent pas leurs clients.
 */
export const metadata: Metadata = {
  manifest: "/app.webmanifest",
  appleWebApp: { capable: true, title: site.name, statusBarStyle: "default" },
};

const ITEMS: (PanelNavItem & { needs?: Action })[] = [
  { path: "", label: "Accueil", icon: <House aria-hidden="true" /> },
  { path: "/commandes", label: "Commandes", icon: <BellRing aria-hidden="true" />, needs: "orders.handle" },
  { path: "/menu", label: "Carte", icon: <BookOpenText aria-hidden="true" />, needs: "items.toggle" },
  { path: "/tables", label: "Tables et QR Codes", icon: <QrCode aria-hidden="true" />, needs: "tables.edit" },
  { path: "/apparence", label: "Apparence", icon: <Palette aria-hidden="true" />, needs: "page.edit" },
  { path: "/informations", label: "Informations", icon: <Store aria-hidden="true" />, needs: "page.edit" },
  { path: "/statistiques", label: "Statistiques", icon: <ChartColumn aria-hidden="true" />, needs: "stats.view" },
  { path: "/equipe", label: "Équipe", icon: <Users aria-hidden="true" />, needs: "team.manage" },
  { path: "/abonnement", label: "Abonnement", icon: <CreditCard aria-hidden="true" />, needs: "billing.manage" },
  { path: "/aide", label: "Aide", icon: <LifeBuoy aria-hidden="true" />, needs: "page.edit" },
];

/** Le bandeau qui dit où en est l'abonnement, quand il y a quelque chose à savoir (ARCHITECTURE.md §8). */
function StateBanner({ panel, href, phone }: { panel: PanelState; href: string; phone: string }) {
  const days = `${panel.daysLeft} jour${panel.daysLeft > 1 ? "s" : ""}`;
  const messages: Partial<Record<PanelState["state"], [string, string]>> = {
    trial: ["bg-accent-soft text-accent-text", `Essai gratuit : encore ${days}.`],
    grace: ["bg-warning-soft text-warning-text", "Votre abonnement a expiré. Renouvelez-le pour que rien ne s'arrête."],
    limited: [
      "bg-danger-soft text-danger-text",
      "Abonnement expiré : votre carte reste visible, mais la commande est coupée et vous ne pouvez plus rien modifier.",
    ],
    offline: ["bg-danger-soft text-danger-text", "Abonnement expiré : votre page n'est plus en ligne."],
    suspended: ["bg-danger-soft text-danger-text", `Votre établissement est suspendu. Écrivez-nous au ${phone}.`],
  };
  const message = messages[panel.state];
  // Pendant l'essai, on ne le rappelle que la dernière semaine.
  if (!message || (panel.state === "trial" && panel.daysLeft > 7)) return null;
  return (
    <p className={cn("px-5 py-2.5 text-center text-sm font-semibold sm:px-8", message[0])}>
      {message[1]}{" "}
      <Link href={href} className="underline underline-offset-4">
        Voir mon abonnement
      </Link>
    </p>
  );
}

/** Les bandeaux qui ne parlent pas de l'abonnement : corbeille, rôle essayé, travaux, annonces. */
async function Notices({ establishment, panel, role }: { establishment: Establishment; panel: PanelState; role: Role | null }) {
  const [settings, announcements] = await Promise.all([getSettings(), currentAnnouncements(panel)]);
  const bar = "px-5 py-2.5 text-center text-sm font-semibold sm:px-8";
  return (
    <>
      {(establishment.test || role) && (
        <div className={cn(bar, "flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-fg text-surface")}>
          <span>{role ? `Vous voyez ce que voit : ${ROLE_LABELS[role]}.` : "Restaurant de test."}</span>
          <form action={stopViewAs.bind(null, establishment.id)}>
            <button type="submit" className="underline underline-offset-4">
              Revenir à l&apos;administration
            </button>
          </form>
        </div>
      )}
      {establishment.deletedAt && <p className={cn(bar, "bg-danger-soft text-danger-text")}>Cet établissement est à la corbeille : sa page est hors ligne.</p>}
      {settings.maintenance && <p className={cn(bar, "bg-warning-soft text-warning-text")}>{settings.maintenanceMessage}</p>}
      {announcements.map((announcement) => (
        <p key={announcement.id} className={cn(bar, announcement.tone === "warning" ? "bg-warning-soft text-warning-text" : "bg-accent-soft text-accent-text")}>
          {announcement.text}
        </p>
      ))}
    </>
  );
}

/** Le cadre du tableau de bord d'un établissement : son menu, son état, puis la page demandée. */
export default async function PanelLayout({ children, params }: LayoutProps<"/app/[estId]">) {
  const { estId } = await params;
  const { establishment, member } = await requireAccess(estId);
  // Tant que la création guidée n'est pas terminée, c'est elle qu'on affiche.
  if (establishment.subscription === null) redirect(`/app/${estId}/creation`);

  const [settings, role] = await Promise.all([getSettings(), viewedRole(estId)]);
  const panel = panelState(establishment, catalogOf(settings));
  const base = `/app/${estId}`;
  const items = ITEMS.filter((item) => !item.needs || can(member.role, item.needs)).map(({ path, label, icon }) => ({
    path,
    label,
    icon,
  }));
  const footLink = "flex h-10 items-center gap-2.5 rounded-md px-3 text-sm font-semibold text-fg-muted hover:bg-fg/7 hover:text-fg";

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 z-30 flex flex-col border-b border-line bg-surface-raised lg:h-dvh lg:border-r lg:border-b-0 lg:p-4">
        <div className="flex items-center gap-3 px-4 py-3 lg:px-2 lg:pb-5">
          <Link href="/app" aria-label="Mes établissements" className="shrink-0 rounded-sm">
            <LogoMark className="size-9" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display leading-tight font-bold">{establishment.name}</p>
            <p className="truncate text-xs text-fg-muted">{ROLE_LABELS[member.role]}</p>
          </div>
          <a
            href={`/${establishment.slug}`}
            target="_blank"
            rel="noopener"
            className="flex h-9 items-center gap-1.5 rounded-sm border border-line-strong px-3 text-sm font-semibold lg:hidden"
          >
            Ma page
            <ExternalLink aria-hidden="true" className="size-3.5" />
          </a>
          <Link
            href="/app/compte"
            aria-label="Mon compte"
            className="grid size-9 place-items-center rounded-sm border border-line-strong lg:hidden"
          >
            <UserRound aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <PanelNav base={base} items={items} />
        <div className="mt-auto hidden border-t border-line pt-3 lg:block">
          <a href={`/${establishment.slug}`} target="_blank" rel="noopener" className={footLink}>
            <ExternalLink aria-hidden="true" className="size-[1.125rem]" />
            Voir ma page
          </a>
          <Link href="/app/compte" className={footLink}>
            <UserRound aria-hidden="true" className="size-[1.125rem]" />
            Mon compte
          </Link>
          <form action={signOut}>
            <button type="submit" className={cn(footLink, "w-full")}>
              <LogOut aria-hidden="true" className="size-[1.125rem]" />
              Me déconnecter
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0">
        <Notices establishment={establishment} panel={panel} role={role} />
        <StateBanner panel={panel} href={`${base}/abonnement`} phone={contactOf(settings).display} />
        <main className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
