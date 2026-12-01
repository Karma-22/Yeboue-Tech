"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { GuestResult } from "@/app/[slug]/actions";
import type { Order, OrderStatus, Tab } from "@/lib/db/types";
import { isOpen } from "@/lib/orders/rules";
import { dishesOf, draftLines, guestName, isDue, ranked } from "@/lib/orders/tab";
import { currentOrder, setCurrentOrder } from "@/lib/public/memory";
import { cn } from "@/lib/utils/cn";
import { accentStyle } from "@/lib/utils/color";
import { Bill } from "./tracker/bill";
import { TRACKER_COPY } from "./tracker/copy";
import { OrderStatusView } from "./tracker/order-status";
import { Review } from "./tracker/review";

/*
 * Le suivi par le client (ARCHITECTURE.md §9) : où en est la commande, sa part
 * et le total de la table, sous ses yeux, sans recharger. Une commande d'avant
 * les additions se suit ici aussi, seule.
 */

const STEP: Record<OrderStatus, number> = { new: 0, accepted: 1, ready: 2, served: 3, rejected: -1, cancelled: -1 };
const time = (timestamp: number) => new Date(timestamp).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

interface OrderTrackerProps {
  slug: string;
  establishmentId: string;
  establishmentName: string;
  accent: string;
  /** L'addition de la table. \`null\` : une commande d'avant les additions, suivie seule. */
  initialTab: Tab | null;
  /** Ses commandes, de la plus ancienne à la plus récente. Jamais vide. */
  initialOrders: Order[];
  /** La personne qui tient ce téléphone, si on la reconnaît. */
  me: string | null;
  lang: "fr" | "en";
  backHref: string;
  /** Le client a renvoyé une commande qui était déjà arrivée. */
  repeated: boolean;
  /** Les avis sont ouverts, et ce téléphone n'a pas encore donné le sien. */
  canReview: boolean;
  googleReviewUrl: string;
  cancel: (orderId: string) => Promise<GuestResult>;
  nudge: (orderId: string) => Promise<GuestResult>;
  sendReview: (rating: number, comment: string) => Promise<{ ok: boolean; message: string }>;
}

export function OrderTracker({
  slug,
  establishmentId,
  establishmentName,
  accent,
  initialTab,
  initialOrders,
  me,
  lang,
  backHref,
  repeated,
  canReview,
  googleReviewUrl,
  cancel,
  nudge,
  sendReview,
}: OrderTrackerProps) {
  const copy = TRACKER_COPY[lang];
  const [tab, setTab] = useState(initialTab);
  const [orders, setOrders] = useState<Record<string, Order>>(() => Object.fromEntries(initialOrders.map((order) => [order.id, order])));
  const [fresh, setFresh] = useState(true);
  const vars = useMemo(() => accentStyle(accent) as React.CSSProperties, [accent]);
  const seen = useRef<Record<string, OrderStatus>>(Object.fromEntries(initialOrders.map((order) => [order.id, order.status])));
  const tabId = initialTab?.id;

  // L'écoute en direct n'est téléchargée qu'après l'affichage : la page se lit tout de suite.
  useEffect(() => {
    if (!tabId) return;
    let over = false;
    let stop = () => {};
    import("@/lib/db/live").then(({ watchTab }) => {
      if (over) return;
      stop = watchTab(establishmentId, tabId, (next, live) => {
        setFresh(live);
        if (next) setTab((current) => (current && current.rev > next.rev ? current : next));
      });
    });
    return () => {
      over = true;
      stop();
    };
  }, [establishmentId, tabId]);

  // Chaque commande de l'addition s'écoute à part, par son identifiant ; une nouvelle s'ajoute dès qu'elle paraît.
  const ids = (tab?.orders ?? initialOrders.map((order) => order.id)).join(" ");
  useEffect(() => {
    let over = false;
    let stops: (() => void)[] = [];
    import("@/lib/db/live").then(({ watchOrder }) => {
      if (over) return;
      stops = ids.split(" ").map((id) =>
        watchOrder(establishmentId, id, (next, live) => {
          setFresh(live);
          if (!next) return;
          // Un petit signal quand l'état change, pour qui a posé son téléphone.
          if (seen.current[id] && next.status !== seen.current[id]) navigator.vibrate?.(180);
          seen.current[id] = next.status;
          setOrders((current) => ({ ...current, [id]: next }));
        }),
      );
    });
    return () => {
      over = true;
      stops.forEach((stop) => stop());
    };
  }, [establishmentId, ids]);

  const list = ids.split(" ").map((id) => orders[id]).filter((order): order is Order => order !== undefined);
  const paid = tab?.status === "paid";
  // Ce qu'on regarde : la dernière commande de la table pas encore servie, sinon la dernière envoyée.
  // Ce que le serveur a pris de vive voix se lit à côté.
  const byTable = list.filter((order) => order.by !== "staff");
  const focus = byTable.findLast((order) => isOpen(order.status)) ?? byTable.at(-1) ?? list.findLast((order) => isOpen(order.status)) ?? list.at(-1)!;
  const rest = list.filter((order) => order !== focus);
  const over = paid || (tab === null && !isOpen(focus.status));

  // La carte montre « Suivre ma commande » jusqu'à la fin ; après, il n'y a plus rien à suivre.
  const id = tab?.id ?? focus.id;
  useEffect(() => {
    if (!over) setCurrentOrder(slug, id);
    else if (currentOrder(slug) === id) setCurrentOrder(slug, null);
  }, [slug, id, over]);

  const people = tab ? ranked(tab) : [];
  const many = people.length > 1;
  const words = { person: copy.person, shared: copy.shared };
  const sender = !many ? null : focus.by === "staff" ? copy.byStaff : focus.sentBy === me ? copy.youSent : tab && focus.sentBy ? copy.sentBy(guestName(tab, focus.sentBy, words)) : "";
  const waitingDishes = tab && !paid ? dishesOf(draftLines(tab.draft)) : 0;
  const everyoneServed = list.some((order) => order.status === "served") && !list.some((order) => isOpen(order.status));

  return (
    <main data-theme="light" style={vars} className="min-h-dvh bg-surface px-5 py-8 text-fg">
      <div className="mx-auto max-w-md">
        <p className="flex items-center justify-between gap-3 text-sm font-semibold">
          <span className="truncate">{establishmentName}</span>
          <span className="shrink-0 rounded-md bg-surface-sunken px-3 py-1">
            {tab?.label ?? focus.tableLabel}
            {many && <span className="font-normal text-fg-muted">, {copy.people(people.length)}</span>}
          </span>
        </p>

        {!fresh && (
          <p role="status" className="mt-4 rounded-md bg-warning-soft px-4 py-3 text-sm font-medium text-warning-text">
            {copy.lost}
          </p>
        )}
        {repeated && focus.status === "new" && (
          <p className="mt-4 rounded-md bg-surface-sunken px-4 py-3 text-sm font-medium">{copy.repeated}</p>
        )}

        {/* Un complément refusé ou annulé, alors qu'une autre commande suit son cours. */}
        {tab?.returned && !paid && isDue(focus) && (
          <div role="status" className="mt-4 rounded-lg border border-line-strong bg-surface-raised p-5 text-center">
            <p className="font-display text-lg font-bold">{copy.status[tab.returned.by === "guest" ? "cancelled" : "rejected"][0]}</p>
            <p className="mt-1 text-fg-muted">{[tab.returned.reason && `« ${tab.returned.reason} ».`, copy.comesBack].filter(Boolean).join(" ")}</p>
            <Link href={backHref} className="mt-4 flex h-12 items-center justify-center rounded-md border border-line-strong font-semibold">
              {copy.seeCart}
            </Link>
          </div>
        )}

        <div className="mt-10">
          {paid ? (
            <div role="status" className="text-center">
              <h1 className="type-display-3 animate-rise">{copy.paidTitle}</h1>
              <p className="mt-2 text-fg-muted">{copy.paidText}</p>
            </div>
          ) : (
            <OrderStatusView
              key={focus.id}
              order={focus}
              copy={copy}
              fresh={fresh}
              sender={sender}
              backHref={backHref}
              // Sans le direct, on applique le changement à la main.
              onCancelled={() => setOrders((current) => ({ ...current, [focus.id]: { ...focus, status: "cancelled", cancelledBy: "guest" } }))}
              cancel={() => cancel(focus.id)}
              nudge={() => nudge(focus.id)}
            />
          )}
        </div>

        {!paid && rest.some((order) => isDue(order)) && (
          <ul className="mt-8 grid gap-2">
            {rest.filter(isDue).map((order) => (
              <li key={order.id} className="flex items-center justify-between gap-3 rounded-md bg-surface-sunken px-4 py-2.5 text-sm">
                <span className="text-fg-muted">
                  {time(order.createdAt)}
                  {order.by === "staff" ? `, ${copy.byStaff.toLowerCase()}` : ""}
                </span>
                <span className="font-semibold">{copy.steps[STEP[order.status]]}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8">
          <Bill tab={tab} orders={list} me={me} copy={copy} />
        </div>

        {canReview && (tab ? everyoneServed || paid : focus.status === "served") && (
          <Review copy={copy} googleReviewUrl={googleReviewUrl} sendReview={sendReview} />
        )}

        {waitingDishes > 0 && isDue(focus) && !tab?.returned && (
          <Link href={backHref} className="mt-4 flex min-h-12 items-center justify-between gap-3 rounded-md bg-warning-soft px-4 py-2.5 text-sm font-semibold text-warning-text">
            {copy.draft(waitingDishes)}
            <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
          </Link>
        )}

        <p className={cn("text-center", tab && !paid ? "mt-4" : "mt-8")}>
          {tab && !paid ? (
            <Link href={backHref} className="flex h-12 items-center justify-center rounded-md border border-line-strong font-semibold">
              {copy.add}
            </Link>
          ) : (
            <Link href={backHref} className="font-semibold underline underline-offset-4">
              {copy.back}
            </Link>
          )}
        </p>
      </div>
    </main>
  );
}
