import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { EstablishmentView } from "@/components/public/establishment-view";
import { pagePath } from "@/config/site";
import { findTable } from "@/lib/orders/table-code";
import { loadPublicPage } from "@/lib/public/load";

export async function generateMetadata({ params }: PageProps<"/[slug]/t/[table]">): Promise<Metadata> {
  const page = await loadPublicPage((await params).slug);
  // Une adresse par table, avec son code : les moteurs de recherche ne doivent pas les retenir.
  return page ? { title: { absolute: page.establishment.name }, robots: { index: false } } : {};
}

export default async function TablePage({ params, searchParams }: PageProps<"/[slug]/t/[table]">) {
  const [{ slug, table: ref }, { lang }] = await Promise.all([params, searchParams]);
  const page = await loadPublicPage(slug);
  if (!page) notFound();

  const table = findTable(page.tables, ref);
  // Table supprimée, code changé ou deviné : la carte s'ouvre quand même, sans la commande sur place.
  if (!table) redirect(`/${page.establishment.slug}`);
  if (page.establishment.slug !== slug) redirect(`${pagePath(page.establishment.slug, table)}${lang === "en" ? "?lang=en" : ""}`);
  return <EstablishmentView page={page} table={table} lang={lang === "en" ? "en" : "fr"} />;
}
