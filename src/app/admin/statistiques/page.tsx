import type { Metadata } from "next";
import { Bars } from "@/components/admin/bars";
import { BarChart } from "@/components/dashboard/bar-chart";
import { PageHeader, Section, StatTile } from "@/components/dashboard/page-header";
import { TEMPLATES } from "@/config/templates";
import { activities, loadDays, loadRows, now } from "@/lib/admin/data";
import { byWeek, funnel, top } from "@/lib/admin/stats";
import { requireAdmin } from "@/lib/auth/admin";
import { listUsers } from "@/lib/db/users";
import { formatPrice } from "@/lib/utils/format";
import { TYPE_LABELS } from "@/templates/types";

export const metadata: Metadata = { title: "Statistiques" };

const DAYS = 30;
const WEEKS = 12;

async function load() {
  const at = now();
  const rows = await loadRows();
  const [users, days, seen] = await Promise.all([listUsers(2000), loadDays(rows.clients, DAYS), activities(rows.clients)]);
  const testOwners = new Set(rows.tests.map(({ establishment }) => establishment.ownerId));
  // Le fondateur, qui possède les restaurants de test, n'est pas un client.
  const customers = users.filter((user) => !testOwners.has(user.id));
  return { at, rows: rows.clients, users: customers, days, seen };
}

export default async function StatisticsPage() {
  await requireAdmin("stats");
  const { at, rows, users, days, seen } = await load();
  const sum = (key: "scans" | "orders" | "revenue") => days.reduce((total, day) => total + day[key], 0);
  const points = (key: "scans" | "orders") => days.map((day) => ({ key: day.date, label: day.date.slice(5).split("-").reverse().join("/"), value: day[key] }));
  const signups = byWeek(
    users.map((user) => user.createdAt),
    at,
    WEEKS,
  );

  return (
    <>
      <PageHeader title="Statistiques" description="Tous les restaurants réunis, sauf ceux de test. Relues toutes les cinq minutes." />
      <div className="grid gap-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile label="Scans, 30 jours" value={String(sum("scans"))} />
          <StatTile label="Commandes, 30 jours" value={String(sum("orders"))} />
          <StatTile label="Vendu par les menus, 30 jours" value={formatPrice(sum("revenue"))} />
          <StatTile label="Inscrits, 12 semaines" value={String(signups.reduce((total, week) => total + week.value, 0))} />
        </div>
        <Section title="Où les gens s'arrêtent" description="Chaque ligne ne compte que ceux qui ont passé la précédente. Le pourcentage dit combien continuent.">
          <Bars share steps={funnel(users, rows, seen)} />
        </Section>
        <Section title="Inscriptions par semaine">
          <BarChart label="Inscriptions" unit="semaine" format="count" points={signups} />
        </Section>
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Scans par jour">
            <BarChart label="Scans" format="count" points={points("scans")} />
          </Section>
          <Section title="Commandes par jour">
            <BarChart label="Commandes" format="count" points={points("orders")} />
          </Section>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Section title="Modèles">
            <Bars steps={top(rows.map(({ establishment }) => TEMPLATES[establishment.template].name), 8)} />
          </Section>
          <Section title="Quartiers">
            <Bars steps={top(rows.map(({ establishment }) => establishment.district.trim()), 8)} />
          </Section>
          <Section title="Types">
            <Bars steps={top(rows.map(({ establishment }) => TYPE_LABELS[establishment.type].fr), 8)} />
          </Section>
        </div>
      </div>
    </>
  );
}
