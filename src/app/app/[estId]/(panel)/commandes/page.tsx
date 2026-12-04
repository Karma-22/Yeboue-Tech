import type { Metadata } from "next";
import Link from "next/link";
import { OrdersBoard } from "@/components/dashboard/orders-board";
import type { StaffMenu } from "@/components/dashboard/orders/staff-menu";
import { PageHeader } from "@/components/dashboard/page-header";
import { buttonStyles } from "@/components/ui/button";
import { PLANS } from "@/config/plans";
import { can } from "@/lib/auth/permissions";
import { requireAccess } from "@/lib/auth/session";
import { panelState } from "@/lib/billing/panel";
import { getCatalog } from "@/lib/settings/load";
import { listOrdersSince } from "@/lib/db/orders";
import { listOpenTabs } from "@/lib/db/tabs";
import { loadPublicPage } from "@/lib/public/load";
import { closedNow, closedText } from "@/lib/orders/hours";
import type { Establishment } from "@/lib/db/types";
import { pushPublicKey } from "@/lib/push/notify";

export const metadata: Metadata = { title: "Commandes" };

/** On suit le service en cours : ce qui a été commandé depuis dix-huit heures. */
const SERVICE_MS = 18 * 60 * 60 * 1000;

async function currentService(establishmentId: string) {
  const since = Date.now() - SERVICE_MS;
  const [orders, tabs] = await Promise.all([listOrdersSince(establishmentId, since), listOpenTabs(establishmentId)]);
  return { since, orders, tabs };
}

/** La carte et la salle, pour les commandes prises de vive voix. Lues dans le cache de la page publique : aucune lecture de plus. */
async function staffMenu(slug: string): Promise<StaffMenu> {
  const page = await loadPublicPage(slug);
  return {
    tables: (page?.tables ?? []).map(({ id, label, number }) => ({ id, label, number })),
    categories: (page?.categories ?? [])
      .map((category) => ({
        id: category.id,
        name: category.name,
        items: (page?.items ?? [])
          .filter((item) => item.categoryId === category.id && item.price !== null)
          .map(({ id, name, price, available }) => ({ id, name, price: price ?? 0, available })),
      }))
      .filter((category) => category.items.length > 0),
  };
}

/** La pause, et la fermeture prévue par les horaires, à cet instant. */
function serviceState(establishment: Establishment) {
  const now = Date.now();
  const closed = closedNow(establishment, now);
  return {
    pausedUntil: closed?.reason === "pause" ? (closed.until ?? 0) : null,
    hours: closed?.reason === "hours" ? closedText(closed, now) : null,
  };
}

export default async function OrdersPage({ params }: PageProps<"/app/[estId]/commandes">) {
  const { estId } = await params;
  const { establishment, member } = await requireAccess(estId, "orders.handle");
  const panel = panelState(establishment, await getCatalog());

  if (!panel.features.dineInOrders) {
    return (
      <>
        <PageHeader title="Commandes" />
        <div className="rounded-lg border border-dashed border-line-strong p-8 text-center">
          <p className="font-display text-xl font-bold">La commande sur place n&apos;est pas ouverte.</p>
          <p className="mx-auto mt-2 max-w-md text-fg-muted">
            Elle fait partie de l&apos;offre « {PLANS.menu_orders.name} » : vos clients commandent depuis leur table, et
            la commande arrive ici, en direct. Les commandes à emporter, elles, vous arrivent sur WhatsApp.
          </p>
          {can(member.role, "billing.manage") && (
            <Link href={`/app/${estId}/abonnement`} className={buttonStyles({ className: "mt-6" })}>
              Voir les offres
            </Link>
          )}
        </div>
      </>
    );
  }

  const [{ since, orders, tabs }, menu] = await Promise.all([currentService(estId), staffMenu(establishment.slug)]);
  return (
    <>
      <PageHeader title="Commandes" description="Gardez cette page ouverte pendant le service : les commandes s'y affichent toutes seules." />
      <OrdersBoard establishmentId={estId} initial={{ orders, tabs }} since={since} menu={menu} pushKey={pushPublicKey()} service={serviceState(establishment)} />
    </>
  );
}
