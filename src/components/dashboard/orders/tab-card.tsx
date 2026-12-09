"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Order, OrderStatus, Tab } from "@/lib/db/types";
import { isOpen, STATUS_LABELS } from "@/lib/orders/rules";
import { dishesOf, equalShare, groupLines, guestName, ranked, shares } from "@/lib/orders/tab";
import { formatPrice } from "@/lib/utils/format";

/* Une addition, sur l'écran du personnel : ses commandes, son total, et ce qu'on peut en faire (ARCHITECTURE.md §6.6). */

export const TONE: Record<OrderStatus, "accent" | "signal" | "success" | "neutral" | "danger"> = {
  new: "accent",
  accepted: "signal",
  ready: "success",
  served: "neutral",
  rejected: "danger",
  cancelled: "danger",
};

export const clock = (timestamp: number) => new Date(timestamp).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
export const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;
const words = { person: (rank: number) => `Personne ${rank}`, shared: "à partager" };

export function since(timestamp: number, now: number): string {
  const minutes = Math.max(0, Math.round((now - timestamp) / 60_000));
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  return `Il y a ${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}

/** Ce que le personnel peut faire d'une commande et d'une addition. */
export interface BoardActions {
  pending: boolean;
  advance: (order: Order, status: OrderStatus) => void;
  reject: (order: Order) => void;
  pay: (tab: Tab) => void;
  keep: (tab: Tab) => void;
  addTo: (tab: Tab) => void;
  /** Les boutons que ce poste a le droit de toucher (ARCHITECTURE.md §2). */
  may: (to: OrderStatus) => boolean;
}

/** Les plats d'une commande, et les remarques. `tab` : pour dire à qui est chaque plat, quand ils sont plusieurs. */
export function Dishes({ order, tab }: { order: Order; tab: Tab | null }) {
  const many = tab !== null && ranked(tab).length > 1;
  return (
    <>
      <ul className="mt-3 grid gap-1.5">
        {groupLines(order.lines).map((line) => (
          <li key={`${line.itemId}/${line.price}/${line.added}`} className="flex items-baseline gap-2.5">
            <span className="shrink-0 font-display font-bold tabular-nums">{line.quantity} ×</span>
            <span className="min-w-0 break-words">
              {line.name}
              {line.added && <span className="ml-2 rounded-xs bg-warning px-1.5 py-0.5 text-xs font-semibold text-ink">ajouté</span>}
            </span>
            {many && order.by === "guest" && (
              <span className="ml-auto shrink-0 text-right text-sm text-fg-muted">{line.who.map((who) => guestName(tab, who, words)).join(", ")}</span>
            )}
          </li>
        ))}
      </ul>
      {(order.notes && order.notes.length > 0 ? order.notes : order.note ? [{ who: "", text: order.note }] : []).map((note, index) => (
        <p key={index} className="mt-3 rounded-md bg-warning-soft px-3 py-2 text-sm font-medium break-words text-warning-text">
          {many && note.who ? `${guestName(tab, note.who, words)} : ` : ""}« {note.text} »
        </p>
      ))}
    </>
  );
}

/** Une commande : ses plats, pour qui, les remarques, et ses boutons. `tab` : pour les prénoms. */
export function OrderRound({ order, tab, now, title, actions }: { order: Order; tab: Tab | null; now: number; title: string | null; actions: BoardActions }) {
  const open = isOpen(order.status);
  const badge = (
    <Badge tone={TONE[order.status]} dot={order.status === "new" ? "live" : false}>
      {order.status === "cancelled" && order.cancelledBy === "guest" ? "Annulée par le client" : STATUS_LABELS[order.status]}
    </Badge>
  );

  // Terminée : une seule ligne suffit, la place est pour ce qui reste à faire.
  if (!open) {
    return (
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0 text-fg-muted">
          <span className="font-semibold text-fg">{clock(order.createdAt)}</span> {groupLines(order.lines).map((line) => `${line.quantity} × ${line.name}`).join(", ")}
        </span>
        <span className="shrink-0">{badge}</span>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-muted">
          {title && <span className="rounded-xs bg-warning px-1.5 py-0.5 font-semibold whitespace-nowrap text-ink">{title}</span>}
          <span className="whitespace-nowrap">{since(order.createdAt, now)}</span>
        </p>
        {badge}
      </div>
      {order.status === "new" && order.nudgedAt && (
        <p className="mt-1 text-sm font-semibold text-danger-text">Le client relance ({clock(order.nudgedAt)})</p>
      )}
      <Dishes order={order} tab={tab} />
      <OrderButtons order={order} actions={actions} />
    </div>
  );
}

/** Les gestes sur une commande, selon son état et le poste de celui qui regarde. */
export function OrderButtons({ order, actions }: { order: Order; actions: BoardActions }) {
  const { may, pending } = actions;
  const buttons = [
    order.status === "new" && may("rejected") && (
      <Button key="refuser" variant="outline" disabled={pending} onClick={() => actions.reject(order)}>
        Refuser
      </Button>
    ),
    order.status === "new" && may("accepted") && (
      <Button key="accepter" className="flex-1" disabled={pending} onClick={() => actions.advance(order, "accepted")}>
        Accepter
      </Button>
    ),
    order.status === "accepted" && may("cancelled") && (
      <Button key="annuler" variant="outline" disabled={pending} onClick={() => actions.advance(order, "cancelled")}>
        Annuler
      </Button>
    ),
    order.status === "accepted" && may("ready") && (
      <Button key="prete" variant="secondary" className="flex-1" disabled={pending} onClick={() => actions.advance(order, "ready")}>
        Prête
      </Button>
    ),
    order.status === "ready" && may("served") && (
      <Button key="servie" variant="secondary" className="flex-1" disabled={pending} onClick={() => actions.advance(order, "served")}>
        Servie
      </Button>
    ),
  ].filter(Boolean);
  return buttons.length > 0 ? <div className="mt-4 flex gap-2">{buttons}</div> : null;
}

/** « Partager » : la part de chacun, ou des parts égales. Le seul endroit où un nombre de personnes sert. */
function Split({ tab, orders }: { tab: Tab; orders: Order[] }) {
  const people = ranked(tab);
  const [parts, setParts] = useState(Math.max(2, people.length));
  return (
    <div className="grid gap-2 rounded-md bg-surface-sunken p-4 text-sm">
      {people.length > 1 && (
        <ul className="grid gap-1 border-b border-line pb-2">
          {shares(tab, orders).map((part) => (
            <li key={part.key} className="flex justify-between gap-3">
              <span>{guestName(tab, part.key, words)}</span>
              <span className="font-semibold tabular-nums">{formatPrice(part.sum)}</span>
            </li>
          ))}
          <li className="text-fg-muted">Ce qui est à partager, ou pris de vive voix, est divisé entre tous.</li>
        </ul>
      )}
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5">
          Parts égales
          <button
            type="button"
            onClick={() => setParts((count) => Math.max(2, count - 1))}
            aria-label="Une part de moins"
            className="grid size-11 place-items-center rounded-md border border-line-strong bg-surface-raised"
          >
            <Minus aria-hidden="true" className="size-4" />
          </button>
          <span className="w-6 text-center font-semibold tabular-nums">{parts}</span>
          <button
            type="button"
            onClick={() => setParts((count) => Math.min(50, count + 1))}
            aria-label="Une part de plus"
            className="grid size-11 place-items-center rounded-md border border-line-strong bg-surface-raised"
          >
            <Plus aria-hidden="true" className="size-4" />
          </button>
        </span>
        <span className="text-right font-semibold tabular-nums">{formatPrice(equalShare(tab.total, parts))} chacun</span>
      </div>
    </div>
  );
}

/** « 4 personnes, 7 plats ». Le nombre de personnes n'est dit que si on le connaît vraiment. */
export function summary(tab: Tab): string {
  const people = ranked(tab).length;
  return [people > 1 ? plural(people, "personne") : "", tab.dishes > 0 ? plural(tab.dishes, "plat") : ""].filter(Boolean).join(", ");
}

/** La carte d'une addition. `compact` : tout est servi, il ne reste qu'à payer. */
export function TabCard({ tab, orders, now, compact = false, actions }: { tab: Tab; orders: Order[]; now: number; compact?: boolean; actions: BoardActions }) {
  const [split, setSplit] = useState(false);
  const guestRounds = orders.filter((order) => order.by !== "staff");
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate font-display text-xl leading-tight font-bold">{tab.label}</p>
        <p className="shrink-0 text-sm text-fg-muted">{summary(tab)}</p>
      </div>

      {tab.strangers && (
        <div className="mt-3 rounded-md bg-warning-soft px-4 py-3 text-sm text-warning-text">
          <p className="font-semibold">De nouveaux clients sont arrivés à cette table. Cette addition est-elle payée ?</p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <Button variant="secondary" disabled={actions.pending} onClick={() => actions.pay(tab)}>
              Oui, payée
            </Button>
            <Button variant="outline" disabled={actions.pending} onClick={() => actions.keep(tab)}>
              Pas encore
            </Button>
          </div>
        </div>
      )}

      {!compact && (
        <ul className="mt-3 grid gap-4">
          {orders.map((order) => (
            <li key={order.id} className="border-t border-line pt-3 first:border-t-0 first:pt-0">
              <OrderRound
                order={order}
                tab={tab}
                now={now}
                title={order.by === "staff" ? "Pris de vive voix" : order !== guestRounds[0] ? "Complément" : null}
                actions={actions}
              />
            </li>
          ))}
        </ul>
      )}

      {split && (
        <div className="mt-4">
          <Split tab={tab} orders={orders} />
        </div>
      )}
      {/* Le total et « Payée » d'abord, puis les deux gestes de la salle : sur un téléphone, rien ne se casse en deux. */}
      <div className="mt-auto pt-4">
        <div className="grid gap-3 border-t border-line pt-3">
          <div className="flex items-center justify-between gap-3">
            <span className="font-display text-xl font-bold tabular-nums">{formatPrice(tab.total)}</span>
            <Button variant="secondary" disabled={actions.pending} onClick={() => actions.pay(tab)}>
              Payée
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" aria-expanded={split} onClick={() => setSplit(!split)}>
              Partager
            </Button>
            <Button variant="outline" onClick={() => actions.addTo(tab)}>
              <Plus aria-hidden="true" className="size-4" />
              Ajouter
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

/** Une commande seule : d'avant les additions, ou dont l'addition est déjà payée. */
export function LoneOrder({ order, paid, now, actions }: { order: Order; paid: boolean; now: number; actions: BoardActions }) {
  return (
    <>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate font-display text-xl leading-tight font-bold">{order.tableLabel}</p>
        {paid && <Badge tone="success">Payée</Badge>}
      </div>
      <OrderRound order={order} tab={null} now={now} title={null} actions={actions} />
      <p className="mt-4 border-t border-line pt-3 text-right text-sm text-fg-muted">
        {plural(dishesOf(order.lines), "plat")}, <span className="font-display text-lg font-bold text-fg tabular-nums">{formatPrice(order.total)}</span>
      </p>
    </>
  );
}
