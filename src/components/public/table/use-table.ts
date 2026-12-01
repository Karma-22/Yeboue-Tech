"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Tab } from "@/lib/db/types";
import { guestName, SHARED } from "@/lib/orders/tab";
import { callTable, type TablePlace } from "@/lib/public/table-api";
import { IDLE_TABLE, TableStore, type TableLink, type TableState } from "@/lib/public/table-store";
import { fill, type TableLabels } from "../shell-labels";

/* Le panier de la table, branché sur la page (ARCHITECTURE.md §6.5). */

/** Attend que la carte soit affichée et que le téléphone ait un moment : elle passe d'abord. */
function quiet(): Promise<void> {
  return new Promise((resolve) => {
    const rest = () => ("requestIdleCallback" in window ? window.requestIdleCallback(() => resolve(), { timeout: 3_000 }) : setTimeout(resolve, 1_200));
    if (document.readyState === "complete") rest();
    else window.addEventListener("load", rest, { once: true });
  });
}

const watch: NonNullable<TableLink["watch"]> = async (tab, onChange) => {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) throw new Error("Ce téléphone économise ses données : le panier se met à jour à chaque geste.");
  await quiet();
  const { watchTab } = await import("@/lib/db/live");
  return watchTab(tab.establishmentId, tab.id, onChange);
};

export interface Table {
  store: TableStore;
  state: TableState;
}

const nothing = () => () => {};
const idle = () => IDLE_TABLE;

/** Le panier de la table, ou \`null\` si la page n'est pas celle d'une table. */
export function useTable(place: TablePlace | null): Table | null {
  const [store] = useState(() =>
    place ? new TableStore({ call: (request) => callTable(place, request), watch, visible: () => document.visibilityState === "visible" }) : null,
  );
  const state = useSyncExternalStore(store?.subscribe ?? nothing, store?.get ?? idle, idle);

  useEffect(() => {
    if (!store) return;
    store.start();
    // La page revient à l'écran, ou Internet revient : on rattrape le retard sans attendre.
    const wake = () => {
      if (document.visibilityState === "visible") store.wake();
      // L'écran se verrouille, ou on change d'application : les derniers gestes partent maintenant.
      else void store.flush();
    };
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("pagehide", wake);
    return () => {
      store.stop();
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("pagehide", wake);
    };
  }, [store]);

  return store ? { store, state } : null;
}

/** Comment nommer les personnes, dans la langue du client. */
export function words(labels: TableLabels) {
  return { person: (rank: number) => fill(labels.person, { n: rank }), shared: labels.sharedTitle };
}

/** « Koffi, Awa et Personne 3 ». */
export function listNames(tab: Pick<Tab, "guests">, keys: string[], labels: TableLabels): string {
  const names = keys.map((key) => guestName(tab, key, words(labels)));
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} ${labels.and} ${names.at(-1)}`;
}

/** Une couleur par personne. Toutes se lisent en blanc sur fond plein. */
const COLORS = ["#0b6e75", "#7a2e63", "#a8452a", "#3d4eac", "#4f5d17", "#7c5200", "#2d6a3e", "#8a2542"];
export function guestColor(tab: Pick<Tab, "guests">, key: string): string {
  const guest = tab.guests[key];
  return key === SHARED || !guest ? "#4b5468" : COLORS[(guest.rank - 1) % COLORS.length];
}
