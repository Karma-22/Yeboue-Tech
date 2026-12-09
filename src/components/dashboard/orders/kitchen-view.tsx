"use client";

import { AnimatePresence, motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import type { Order, OrderStatus } from "@/lib/db/types";
import { STATUS_LABELS } from "@/lib/orders/rules";
import { groupLines } from "@/lib/orders/tab";
import { cn } from "@/lib/utils/cn";
import { clock, Dishes, OrderButtons, since, TONE, type BoardActions } from "./tab-card";

/*
 * L'écran de la cuisine (ARCHITECTURE.md §6.6) : un bon par commande, sans
 * aucun prix. Elle accepte, prépare, dit « Prête » ; le serveur fait le reste.
 */

/** Le plus ancien d'abord ; un client qui relance passe devant. */
const queue = (orders: Order[], status: OrderStatus) =>
  orders
    .filter((order) => order.status === status)
    .sort((a, b) => (a.nudgedAt ? 0 : 1) - (b.nudgedAt ? 0 : 1) || a.createdAt - b.createdAt);

/** Un bon de cuisine : la table, depuis quand, les plats, les remarques, les boutons. */
function Ticket({ order, now, actions }: { order: Order; now: number; actions: BoardActions }) {
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 font-display text-xl leading-tight font-bold break-words">{order.tableLabel}</p>
        <Badge tone={TONE[order.status]} dot={order.status === "new" ? "live" : false}>
          {STATUS_LABELS[order.status]}
        </Badge>
      </div>
      <p className="mt-1 text-sm text-fg-muted">
        {order.by === "staff" && <span className="mr-2 rounded-xs bg-warning px-1.5 py-0.5 font-semibold text-ink">Pris par le serveur</span>}
        {since(order.createdAt, now)}, à {clock(order.createdAt)}
      </p>
      {order.status === "new" && order.nudgedAt && (
        <p className="mt-1 text-sm font-semibold text-danger-text">Le client relance ({clock(order.nudgedAt)})</p>
      )}
      <Dishes order={order} tab={null} />
      <OrderButtons order={order} actions={actions} />
    </>
  );
}

function Column({ title, hint, orders, now, actions, empty }: { title: string; hint?: string; orders: Order[]; now: number; actions: BoardActions; empty: string }) {
  return (
    <section className="mb-10">
      <h2 className="font-display text-lg font-bold">
        {title} ({orders.length})
      </h2>
      {hint && <p className="mt-1 text-sm text-fg-muted">{hint}</p>}
      {orders.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-line-strong p-6 text-center text-fg-muted">{empty}</p>
      ) : (
        <ul className="mt-4 grid items-start gap-4 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {orders.map((order) => (
              <motion.li
                key={order.id}
                layout
                initial={{ opacity: 0, scale: 0.92, y: -12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className={cn("rounded-lg border bg-surface-raised p-5 shadow-sm", order.status === "new" ? "border-accent" : "border-line")}
              >
                <Ticket order={order} now={now} actions={actions} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}

export function KitchenView({ orders, now, actions }: { orders: Order[]; now: number; actions: BoardActions }) {
  const ready = queue(orders, "ready");
  const done = orders.filter((order) => ["served", "rejected", "cancelled"].includes(order.status)).sort((a, b) => b.updatedAt - a.updatedAt);
  return (
    <>
      <Column title="Nouvelles" orders={queue(orders, "new")} now={now} actions={actions} empty="Aucune commande en attente. Elles apparaissent ici, et ça sonne." />
      <Column title="En préparation" orders={queue(orders, "accepted")} now={now} actions={actions} empty="Rien sur le feu." />
      {ready.length > 0 && (
        <section className="mb-10">
          <h2 className="font-display text-lg font-bold">Prêtes ({ready.length})</h2>
          <p className="mt-1 text-sm text-fg-muted">Le serveur est prévenu. Elles disparaissent quand il touche « Servie ».</p>
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface-raised">
            {ready.map((order) => (
              <li key={order.id} className="px-4 py-3 text-sm">
                <span className="font-semibold">{order.tableLabel}</span>
                <span className="text-fg-muted">, prête depuis {clock(order.updatedAt)} : </span>
                {groupLines(order.lines).map((line) => `${line.quantity} × ${line.name}`).join(", ")}
              </li>
            ))}
          </ul>
        </section>
      )}
      {done.length > 0 && (
        <details>
          <summary className="cursor-pointer font-display text-lg font-bold">Terminées ({done.length})</summary>
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface-raised">
            {done.map((order) => (
              <li key={order.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block font-semibold break-words">
                    {order.tableLabel}, {clock(order.createdAt)}
                  </span>
                  <span className="text-fg-muted">{groupLines(order.lines).map((line) => `${line.quantity} × ${line.name}`).join(", ")}</span>
                </span>
                <Badge tone={TONE[order.status]} className="shrink-0">
                  {order.status === "cancelled" && order.cancelledBy === "guest" ? "Annulée par le client" : STATUS_LABELS[order.status]}
                </Badge>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
