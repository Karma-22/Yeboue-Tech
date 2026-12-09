"use client";

import { AnimatePresence, motion } from "motion/react";
import type { Order, Tab } from "@/lib/db/types";
import { clock, Dishes, OrderButtons, type BoardActions } from "./tab-card";

/*
 * « À servir », en tête de l'écran du serveur (ARCHITECTURE.md §6.6) : ce que
 * la cuisine a dit prêt, la plus ancienne d'abord, avec « Servie ».
 */
export function ServeList({ orders, tabs, actions }: { orders: Order[]; tabs: Tab[]; actions: BoardActions }) {
  const ready = orders.filter((order) => order.status === "ready").sort((a, b) => a.updatedAt - b.updatedAt);
  if (ready.length === 0) return null;
  return (
    <section className="mb-10">
      <h2 className="font-display text-lg font-bold">À servir ({ready.length})</h2>
      <ul className="mt-4 grid items-start gap-4 sm:grid-cols-2">
        <AnimatePresence initial={false}>
          {ready.map((order) => (
            <motion.li
              key={order.id}
              layout
              initial={{ opacity: 0, scale: 0.92, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="rounded-lg border border-success bg-surface-raised p-5 shadow-sm"
            >
              <p className="font-display text-xl leading-tight font-bold break-words">{order.tableLabel}</p>
              <p className="mt-1 text-sm text-fg-muted">Prête à {clock(order.updatedAt)}</p>
              <Dishes order={order} tab={tabs.find((tab) => tab.id === order.tabId) ?? null} />
              <OrderButtons order={order} actions={actions} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
}
