import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/**
 * Ce que les moteurs de recherche peuvent lire (ARCHITECTURE.md §4). Le site
 * vitrine et les cartes des restaurants, oui ; les espaces privés, les adresses
 * de table (elles portent un code) et les suivis de commande, non.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/app", "/admin", "/acces-admin", "/acces/", "/api/", "/recu/", "/invitation/", "/verification", "/apercu/", "/*/t/", "/*/commande/"],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
