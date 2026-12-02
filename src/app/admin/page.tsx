import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { LiveRefresh } from "@/components/admin/live-refresh";
import { Empty } from "@/components/admin/parts";
import { PageHeader, Section, StatTile } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { loadLive, loadRows, loadTodo, moneyOf, now } from "@/lib/admin/data";
import { checkHealth } from "@/lib/admin/health";
import { requireAdmin } from "@/lib/auth/admin";
import { adminCan, type AdminRole } from "@/lib/auth/admin-roles";
import { STATE_LABELS } from "@/lib/billing/panel";
import { reminderLink } from "@/lib/billing/reminder";
import { listPayments } from "@/lib/db/admin";
import { listPendingClaims } from "@/lib/db/billing";
import { listOpenHelp, listProspects } from "@/lib/db/crm";
import { STATUS_LABELS } from "@/lib/orders/rules";
import { formatDate, formatDateTime, formatPrice } from "@/lib/utils/format";

/** Tout ce que l'accueil montre, en une fois. Chacun ne charge que ce qu'il a le droit de voir. */
async function load(role: AdminRole) {
  const at = now();
  const rows = await loadRows();
  const can = (right: Parameters<typeof adminCan>[1]) => adminCan(role, right);
  const [todo, live, payments, claims, help, prospects, health] = await Promise.all([
    loadTodo(rows),
    loadLive(rows),
    can("payments.view") ? listPayments(500) : null,
    can("payments.view") ? listPendingClaims() : [],
    can("messages") ? listOpenHelp() : [],
    can("prospects") ? listProspects() : [],
    can("health") ? checkHealth() : null,
  ]);
  const month = new Date(at).toISOString().slice(0, 7);
  const count = (...states: string[]) => rows.clients.filter(({ panel }) => states.includes(panel.state)).length;
  return {
    total: rows.clients.length,
    unfinished: count("none"),
    trials: count("trial"),
    active: count("active"),
    expired: count("grace", "limited", "offline"),
    revenue: payments
      ?.filter((payment) => !payment.voidedAt && new Date(payment.createdAt).toISOString().startsWith(month))
      .reduce((sum, payment) => sum + payment.amount, 0),
    monthly: moneyOf(rows, at).monthly,
    todo,
    live,
    claims,
    help,
    due: prospects.filter((prospect) => prospect.nextAt !== null && prospect.nextAt <= at && prospect.status !== "won" && prospect.status !== "lost"),
    health,
    // À relancer : ce qui se termine dans les cinq jours, et ce qui vient d'expirer.
    toRemind: rows.clients
      .filter(({ panel }) => ((panel.state === "trial" || panel.state === "active") && panel.daysLeft <= 5) || panel.state === "grace")
      .sort((a, b) => a.panel.daysLeft - b.panel.daysLeft),
    recent: rows.clients.slice(0, 6),
  };
}

/** Une ligne de « À faire » : ce que c'est, et où aller. */
function Task({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 py-3 hover:underline hover:underline-offset-4">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-fg-muted">{text}</span>
      </Link>
    </li>
  );
}

export default async function AdminHomePage() {
  const { role, name } = await requireAdmin("home");
  const data = await load(role);
  const can = (right: Parameters<typeof adminCan>[1]) => adminCan(role, right);
  const { todo } = data;
  const tasks = [
    ...data.claims.map((claim) => ({ key: claim.id, href: "/admin/paiements", title: `${claim.establishmentName} dit avoir payé ${formatPrice(claim.amount)}`, text: "Vérifier et confirmer" })),
    ...data.help.map((request) => ({ key: request.id, href: "/admin/messages", title: `${request.establishmentName} : ${request.subject}`, text: "Répondre" })),
    ...data.due.slice(0, 8).map((prospect) => ({ key: prospect.id, href: `/admin/prospects?q=${encodeURIComponent(prospect.name)}`, title: `Relancer ${prospect.name}`, text: prospect.district || "Prospect" })),
    ...todo.unprotected.map((entry) => ({ key: `u${entry.id}`, href: `/admin/etablissements/${entry.id}`, title: `${entry.name} : ${entry.count} table${entry.count > 1 ? "s" : ""} sans code`, text: "« Protéger mes tables » dans son tableau de bord" })),
    ...todo.stuck.slice(0, 8).map((entry) => ({ key: `s${entry.id}`, href: `/admin/etablissements/${entry.id}`, title: `${entry.name} s'est arrêté à l'étape ${entry.step ?? 2} sur 4`, text: `depuis le ${formatDate(entry.since)}` })),
    ...(can("accounts.view")
      ? todo.withoutEstablishment.slice(0, 8).map((entry) => ({ key: `w${entry.id}`, href: `/admin/comptes/${entry.id}`, title: `${entry.name} n'a pas créé son restaurant`, text: `inscrit le ${formatDate(entry.since)}` }))
      : []),
    ...todo.asleep.slice(0, 8).map((entry) => ({ key: `a${entry.id}`, href: `/admin/etablissements/${entry.id}`, title: `${entry.name} n'est plus scanné`, text: entry.everScanned ? "rien depuis une semaine" : "jamais scanné" })),
  ];

  return (
    <>
      <LiveRefresh seconds={60} />
      <PageHeader
        title={`Bonjour ${name.split(" ")[0]}.`}
        description="Les chiffres viennent de la base, à l'instant. Les restaurants de test n'y sont jamais comptés."
        action={
          data.health && (
            <Link href="/admin/sante">
              <Badge tone={data.health.worst === "good" ? "success" : data.health.worst === "bad" ? "danger" : "warning"}>
                {data.health.worst === "good" ? "Tout va bien" : data.health.summary}
              </Badge>
            </Link>
          )
        }
      />
      <div className="grid gap-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile label="Établissements" value={String(data.total)} hint={`dont ${data.unfinished} en cours de création`} />
          <StatTile label="Essais en cours" value={String(data.trials)} />
          <StatTile label="Abonnés" value={String(data.active)} hint={`${data.expired} expirés`} />
          {data.revenue !== undefined && (
            <StatTile label="Encaissé ce mois-ci" value={formatPrice(data.revenue)} hint={`${formatPrice(data.monthly)} attendus par mois`} />
          )}
        </div>

        <Section title="À faire">
          {tasks.length === 0 ? (
            <p className="text-fg-muted">Rien ne vous attend.</p>
          ) : (
            <ul className="divide-y divide-line">
              {tasks.map(({ key, ...task }) => (
                <Task key={key} {...task} />
              ))}
            </ul>
          )}
        </Section>

        <Section title="En direct" description="Les commandes en cours chez vos clients. Au-delà de cinq minutes sans réponse, elles passent en rouge.">
          {data.live.length === 0 ? (
            <p className="text-fg-muted">Aucune commande en cours.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.live.slice(0, 20).map((order) => (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="min-w-0">
                    <Link href={`/admin/etablissements/${order.establishmentId}`} className="font-semibold underline underline-offset-4">
                      {order.establishmentName}
                    </Link>
                    <span className="block text-sm text-fg-muted">
                      {order.tableLabel} · {formatDateTime(order.createdAt)}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="tabular-nums">{formatPrice(order.total)}</span>
                    <Badge tone={order.late ? "danger" : "signal"}>{order.late ? "Sans réponse" : STATUS_LABELS[order.status]}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title="À relancer"
          description="Les essais et les abonnements qui se terminent dans les cinq jours, et ceux qui viennent d'expirer. Le bouton ouvre WhatsApp, le message déjà écrit."
        >
          {data.toRemind.length === 0 ? (
            <p className="text-fg-muted">Personne à relancer aujourd&apos;hui.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.toRemind.map(({ establishment, panel }) => {
                const link = reminderLink(establishment, panel);
                const end = establishment.subscription?.periodEndsAt ?? establishment.subscription?.trialEndsAt ?? 0;
                return (
                  <li key={establishment.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link href={`/admin/etablissements/${establishment.id}`} className="font-semibold underline underline-offset-4">
                        {establishment.name}
                      </Link>
                      <p className="text-sm text-fg-muted">
                        {STATE_LABELS[panel.state]} ·{" "}
                        {panel.state === "grace" ? `expiré le ${formatDate(end)}` : `se termine le ${formatDate(end)} (${panel.daysLeft} j)`}
                      </p>
                    </div>
                    {link && (
                      <a href={link} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                        <MessageCircle aria-hidden="true" className="size-4" />
                        Relancer sur WhatsApp
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Derniers inscrits">
          {data.recent.length === 0 ? (
            <Empty>Aucun établissement pour l&apos;instant.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {data.recent.map(({ establishment, panel }) => (
                <li key={establishment.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link href={`/admin/etablissements/${establishment.id}`} className="font-semibold underline underline-offset-4">
                      {establishment.name}
                    </Link>
                    <p className="text-sm text-fg-muted">
                      {establishment.district} · créé le {formatDate(establishment.createdAt)}
                    </p>
                  </div>
                  <Badge tone={panel.state === "active" || panel.state === "trial" ? "success" : panel.state === "none" ? "neutral" : "warning"}>
                    {STATE_LABELS[panel.state]}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
