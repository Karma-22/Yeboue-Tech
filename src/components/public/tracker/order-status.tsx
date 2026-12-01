"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Check, ChefHat, Hourglass, Utensils, X } from "lucide-react";
import type { GuestResult } from "@/app/[slug]/actions";
import type { Order, OrderStatus } from "@/lib/db/types";
import { canNudge, NUDGE_AFTER_MS } from "@/lib/orders/rules";
import { cn } from "@/lib/utils/cn";
import type { TrackerCopy } from "./copy";

const STEP: Record<OrderStatus, number> = { new: 0, accepted: 1, ready: 2, served: 3, rejected: -1, cancelled: -1 };
const time = (timestamp: number) => new Date(timestamp).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

interface OrderStatusViewProps {
  order: Order;
  copy: TrackerCopy;
  /** La réponse vient vraiment de la base. */
  fresh: boolean;
  /** « Awa a envoyé la commande de la table. » Absent : seul à table. */
  sender: string | null;
  /** La commande est revenue dans le panier : le chemin pour y retourner. */
  backHref: string;
  /** Ce téléphone vient de l'annuler lui-même. */
  onCancelled: () => void;
  cancel: () => Promise<GuestResult>;
  nudge: () => Promise<GuestResult>;
}

/**
 * Où en est une commande. La page ne dit jamais « reçue » tant que personne n'a
 * répondu : elle dit « en attente », et relance le personnel.
 */
export function OrderStatusView({ order, copy, fresh, sender, backHref, onCancelled, cancel, nudge }: OrderStatusViewProps) {
  const [now, setNow] = useState(order.createdAt);
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [mine, setMine] = useState(false);
  const [busy, start] = useTransition();
  const reminded = useRef(false);

  // Le temps passe, tant qu'on attend une réponse.
  const waiting = order.status === "new";
  useEffect(() => {
    if (!waiting) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 5_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [waiting]);

  // Deux minutes sans réponse : la page relance le personnel une fois, toute seule.
  const late = waiting && now - order.createdAt >= NUDGE_AFTER_MS;
  useEffect(() => {
    if (!late || reminded.current || (order.nudges ?? 0) > 0) return;
    reminded.current = true;
    nudge().catch(() => {
      reminded.current = false;
    });
  }, [late, order.nudges, nudge]);

  const remind = () =>
    start(async () => {
      const result = await nudge().catch((): GuestResult => ({ ok: false, reason: "error" }));
      setMessage(result.ok || result.reason === "wait" ? null : copy.failed);
    });

  const doCancel = () =>
    start(async () => {
      const result = await cancel().catch((): GuestResult => ({ ok: false, reason: "error" }));
      setAsking(false);
      setMessage(result.ok ? null : result.reason === "late" ? copy.cancelLate : copy.failed);
      if (!result.ok) return;
      setMine(true);
      onCancelled();
    });

  const step = STEP[order.status];
  const failed = step === -1;
  const [title, standard] = copy.status[order.status];
  const byGuest = order.status === "cancelled" && order.cancelledBy === "guest";
  const subtitle = byGuest ? (sender === null || mine ? copy.cancelledByYou : copy.cancelledByTable) : failed && order.rejectReason ? order.rejectReason : standard;
  // Annulée par la table, ou refusée avant d'être acceptée : les plats sont revenus dans le panier.
  const returns = order.tabId !== undefined && (byGuest || order.status === "rejected");
  const Icon = failed ? X : order.status === "served" ? Utensils : waiting ? (late ? Hourglass : Check) : ChefHat;

  return (
    <section>
      <div className="text-center">
        <div
          key={order.status}
          className={cn(
            "mx-auto grid size-20 animate-rise place-items-center rounded-full",
            failed ? "bg-danger-soft text-danger-text" : "bg-(--brand) text-(--on-brand)",
          )}
        >
          <Icon aria-hidden="true" strokeWidth={2.25} className="size-9" />
        </div>
        {/* L'état est annoncé aux lecteurs d'écran quand il change ; le titre reste un titre. */}
        <div role="status">
          <h1 key={title} className="type-display-3 mt-6 animate-rise">
            {title}
          </h1>
          <p className="mt-2 text-fg-muted">{subtitle}</p>
        </div>
        {sender && !failed && <p className="mt-1 text-sm text-fg-muted">{sender}</p>}
        {!failed && order.status !== "served" && fresh && <p className="mt-4 text-sm font-semibold text-signal-text">{copy.live}</p>}
      </div>

      {late && (
        <div role="alert" className="mt-6 rounded-lg border border-line-strong bg-surface-raised p-5 text-center">
          <p className="font-display text-lg font-bold">{copy.late}</p>
          <p className="mt-1 text-fg-muted">{copy.lateHint}</p>
          {canNudge(order, now) ? (
            <button
              type="button"
              onClick={remind}
              disabled={busy}
              className="mt-4 h-12 w-full rounded-md bg-fg font-semibold text-surface disabled:opacity-40"
            >
              {copy.nudge}
            </button>
          ) : (
            order.nudgedAt && <p className="mt-3 text-sm font-semibold">{copy.nudged(time(order.nudgedAt))}</p>
          )}
        </div>
      )}

      {message && (
        <p role="alert" className="mt-6 rounded-md bg-danger-soft px-4 py-3 text-sm font-medium text-danger-text">
          {message}
        </p>
      )}

      {returns && (
        <div className="mt-6 rounded-lg border border-line-strong bg-surface-raised p-5 text-center">
          <p className="font-semibold">{copy.comesBack}</p>
          <Link href={backHref} className="mt-4 flex h-12 items-center justify-center rounded-md bg-(--brand) font-semibold text-(--on-brand)">
            {copy.seeCart}
          </Link>
        </div>
      )}

      {!failed && (
        <ol className="mt-8 grid grid-cols-4 gap-1.5">
          {copy.steps.map((label, index) => (
            <li key={label} aria-current={index === step ? "step" : undefined} className="text-center">
              <span className={cn("block h-1.5 rounded-full transition-colors duration-500", index <= step ? "bg-(--brand)" : "bg-line")} />
              <span className={cn("mt-2 block text-[0.6875rem] leading-tight font-semibold", index <= step ? "text-fg" : "text-fg-subtle")}>{label}</span>
            </li>
          ))}
        </ol>
      )}

      {waiting &&
        (asking ? (
          <div className="mt-6 rounded-lg border border-line-strong p-5 text-center">
            <p className="font-semibold">{copy.cancelAsk}</p>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setAsking(false)} className="h-12 flex-1 rounded-md border border-line-strong font-semibold">
                {copy.cancelNo}
              </button>
              <button
                type="button"
                onClick={doCancel}
                disabled={busy}
                className="h-12 flex-1 rounded-md bg-danger-soft font-semibold text-danger-text disabled:opacity-40"
              >
                {copy.cancelYes}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setAsking(true)} className="mt-6 h-12 w-full rounded-md border border-line-strong font-semibold">
            {copy.cancel}
          </button>
        ))}
    </section>
  );
}
