import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cancelOrder, nudge, sendReview } from "@/app/[slug]/actions";
import { Unavailable } from "@/components/public/establishment-view";
import { OrderTracker } from "@/components/public/order-tracker";
import { pagePath } from "@/config/site";
import { getOrder, hasReview } from "@/lib/db/orders";
import { getTab, getTabOrders } from "@/lib/db/tabs";
import { guestOf } from "@/lib/orders/tab";
import { loadPublicPage } from "@/lib/public/load";
import { publicView } from "@/lib/public/view";
import { getCatalog } from "@/lib/settings/load";
import { knownDevice } from "@/lib/utils/rate-limit";

/*
 * Le suivi de l'addition d'une table (ARCHITECTURE.md §6.5) : le client y arrive
 * juste après l'avoir envoyée. Une commande d'avant les additions s'y suit seule.
 */

export const metadata: Metadata = { title: "Votre commande", robots: { index: false } };

export default async function OrderPage({ params, searchParams }: PageProps<"/[slug]/commande/[orderId]">) {
  const [{ slug, orderId: id }, { lang, deja }] = await Promise.all([params, searchParams]);
  const page = await loadPublicPage(slug);
  if (!page) notFound();
  const { establishment } = page;
  const view = publicView(establishment, true, await getCatalog());
  if (!view.online) return <Unavailable name={establishment.name} />;

  const tab = await getTab(establishment.id, id);
  const order = tab ? null : await getOrder(establishment.id, id);
  const orders = tab ? await getTabOrders(tab) : order ? [order] : [];
  if (orders.length === 0) notFound();

  const device = await knownDevice();
  const canReview = view.reviews && !(device && (await hasReview(establishment.id, `${id}-${device}`)));
  const english = lang === "en" && establishment.english;
  const table = page.tables.find((entry) => entry.id === orders[0].tableId);
  const back = pagePath(establishment.slug, table);

  return (
    <OrderTracker
      establishmentId={establishment.id}
      establishmentName={establishment.name}
      accent={establishment.accentColor}
      initialTab={tab}
      initialOrders={orders}
      me={tab && device ? guestOf(tab, device) : null}
      lang={english ? "en" : "fr"}
      backHref={english ? `${back}?lang=en` : back}
      canReview={canReview}
      googleReviewUrl={establishment.googleReviewUrl}
      slug={establishment.slug}
      // Le client a renvoyé une commande qui était déjà arrivée : on le lui dit.
      repeated={deja === "1"}
      cancel={cancelOrder.bind(null, establishment.slug)}
      nudge={nudge.bind(null, establishment.slug)}
      sendReview={sendReview.bind(null, establishment.slug, id)}
    />
  );
}
