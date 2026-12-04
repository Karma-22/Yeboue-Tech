import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { isPageOnline, subscriptionState } from "@/lib/billing/subscription";
import { listAllEstablishments } from "@/lib/db/establishments";
import { SOLUTION_IDS } from "@/i18n";
import { getCatalog } from "@/lib/settings/load";

/** Refait une fois par jour : un restaurant qui vient d'ouvrir y entre le lendemain. */
export const revalidate = 86_400;

/** Les cartes des restaurants en ligne : elles font venir des clients qui cherchent « menu » et le nom du lieu. */
async function restaurants(): Promise<MetadataRoute.Sitemap> {
  try {
    const [all, catalog] = await Promise.all([listAllEstablishments(5000), getCatalog()]);
    const now = Date.now();
    return all
      .filter((one) => one.published && !one.test && !one.deletedAt && isPageOnline(subscriptionState(one.subscription, now, catalog)))
      .map((one) => ({ url: `${site.url}/${one.slug}`, lastModified: new Date(one.updatedAt), changeFrequency: "weekly", priority: 0.6 }));
  } catch {
    // La base ne répond pas : le plan du site garde au moins ses propres pages.
    return [];
  }
}

/** Le plan du site, pour les moteurs de recherche (ARCHITECTURE.md §4). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${site.url}${path}`,
    changeFrequency: "monthly",
    priority,
    alternates: { languages: { fr: `${site.url}${path.replace(/^\/en(?=\/|$)/, "") || "/"}`, en: `${site.url}/en${path.replace(/^\/en(?=\/|$)/, "")}` } },
  });
  return [
    page("/", 1),
    page("/en", 0.8),
    ...SOLUTION_IDS.flatMap((id) => [page(`/solutions/${id}`, 0.8), page(`/en/solutions/${id}`, 0.6)]),
    ...(await restaurants()),
  ];
}
