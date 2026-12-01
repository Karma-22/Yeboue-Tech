"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { liveToken } from "@/app/app/[estId]/actions";
import type { Order, Tab } from "@/lib/db/types";

/*
 * L'écoute des commandes et des additions en direct, et surtout l'honnêteté sur
 * sa santé : un écran débranché ne doit jamais passer pour un écran à jour
 * (ARCHITECTURE.md §6.6).
 */

/** « lost » : plus rien n'arrive, depuis `lostAt`. */
export type LinkState = "connecting" | "on" | "lost";

/** Une micro-coupure ne déclenche pas l'alerte : le réseau mobile en fait sans cesse. */
const GRACE_MS = 4_000;
/** On vérifie de temps en temps que le site répond : le Wi-Fi peut être là sans Internet derrière. */
const PING_MS = 60_000;

async function reachable(): Promise<boolean> {
  try {
    // Un petit fichier du site, jamais gardé en mémoire : il ne coûte rien au serveur.
    const response = await fetch(`/ping.txt?${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(8_000) });
    return response.ok;
  } catch {
    return false;
  }
}

export function useOrders(establishmentId: string, initial: { orders: Order[]; tabs: Tab[] }, since: number) {
  const [orders, setOrders] = useState(initial.orders);
  /** Les additions pas encore payées. */
  const [tabs, setTabs] = useState(initial.tabs);
  /** Les additions qui viennent d'être payées : leurs commandes pas encore servies restent à l'écran. */
  const [paidIds, setPaidIds] = useState(() => {
    const open = new Set(initial.tabs.map((tab) => tab.id));
    return initial.orders.map((order) => order.tabId ?? "").filter((id) => id !== "" && !open.has(id));
  });
  const firstTabs = useRef(initial.tabs);
  const [link, setLink] = useState<LinkState>("connecting");
  const [lostAt, setLostAt] = useState<number | null>(null);
  const grace = useRef<number | undefined>(undefined);

  const mark = useCallback((up: boolean) => {
    window.clearTimeout(grace.current);
    if (up) {
      setLink("on");
      setLostAt(null);
      return;
    }
    const from = Date.now();
    grace.current = window.setTimeout(() => {
      setLink("lost");
      setLostAt((current) => current ?? from);
    }, GRACE_MS);
  }, []);

  useEffect(() => {
    let over = false;
    let stop = () => {};
    let before = firstTabs.current.map((tab) => tab.id);
    let retryIn = 2_000;
    let timer: number | undefined;

    const again = () => {
      stop();
      if (over) return;
      mark(false);
      timer = window.setTimeout(connect, retryIn);
      retryIn = Math.min(retryIn * 2, 30_000);
    };

    const connect = async () => {
      try {
        const [{ connectStaff, watchOpenTabs, watchOrders }, token] = await Promise.all([import("@/lib/db/live"), liveToken(establishmentId)]);
        await connectStaff(token);
        if (over) return;
        const stopOrders = watchOrders(
          establishmentId,
          since,
          (next, live) => {
            mark(live);
            // Une réponse tirée de la mémoire du téléphone n'apprend rien : on garde ce qu'on a.
            if (!live) return;
            retryIn = 2_000;
            setOrders(next);
          },
          again,
        );
        const stopTabs = watchOpenTabs(
          establishmentId,
          (next, live) => {
            if (!live) return;
            const ids = next.map((tab) => tab.id);
            const gone = before.filter((id) => !ids.includes(id));
            if (gone.length > 0) setPaidIds((current) => [...current, ...gone]);
            before = ids;
            setTabs(next);
          },
          again,
        );
        stop = () => {
          stopOrders();
          stopTabs();
        };
      } catch {
        again();
      }
    };

    // Le navigateur sait tout de suite quand le Wi-Fi tombe ; le reste, c'est la base et le ping qui le disent.
    const offline = () => mark(false);
    const check = async () => {
      if (document.visibilityState === "visible" && !(await reachable()) && !over) mark(false);
    };
    window.addEventListener("offline", offline);
    window.addEventListener("online", check);
    const ping = window.setInterval(check, PING_MS);
    void connect();

    return () => {
      over = true;
      stop();
      window.clearTimeout(timer);
      window.clearTimeout(grace.current);
      window.clearInterval(ping);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", check);
    };
  }, [establishmentId, since, mark]);

  return { orders, setOrders, tabs, setTabs, paidIds, link, lostAt };
}
