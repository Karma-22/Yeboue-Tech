import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";
import { SETTINGS_TAG } from "@/lib/db/core";
import { loadRawSettings } from "@/lib/db/settings";
import { catalogOf, DEFAULT_SETTINGS, readSettings, type Catalog, type SiteSettings } from "./types";

const stored = unstable_cache(() => loadRawSettings(), ["site-settings"], { tags: [SETTINGS_TAG], revalidate: 3600 });

/**
 * Les réglages du site, gardés en cache : les lire ne coûte rien, ni à la page
 * d'un restaurant, ni à la base. Le cache est vidé à chaque enregistrement. Si la
 * base ne répond pas, le site continue avec les valeurs de départ.
 */
export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    return readSettings(await stored());
  } catch (error) {
    console.error("Les réglages n'ont pas pu être lus :", error instanceof Error ? error.message : error);
    return DEFAULT_SETTINGS;
  }
});

/** Le jour de l'ouverture officielle, si elle est encore à venir. */
export async function nextOpening(): Promise<number | null> {
  const { openingAt } = await getSettings();
  return openingAt !== null && openingAt > Date.now() ? openingAt : null;
}

export async function getCatalog(): Promise<Catalog> {
  return catalogOf(await getSettings());
}
