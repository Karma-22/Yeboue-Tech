"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { Order, Tab } from "@/lib/db/types";
import { equalShare, guestName, guestsOf, isDue, mergeLines, ranked, SHARED, shares, sumOf } from "@/lib/orders/tab";
import { formatPrice } from "@/lib/utils/format";
import type { TrackerCopy } from "./copy";

function Row({ label, amount, strong = false }: { label: string; amount: number; strong?: boolean }) {
  return (
    <li className="flex justify-between gap-4">
      <span className={strong ? "font-semibold" : undefined}>{label}</span>
      <span className="shrink-0 tabular-nums">{formatPrice(amount)}</span>
    </li>
  );
}

/** L'addition d'une table seule, ou d'une commande d'avant les additions : les plats, les remarques, le total. */
function Simple({ orders, copy }: { orders: Order[]; copy: TrackerCopy }) {
  const due = orders.filter(isDue);
  const shown = due.length > 0 ? due : orders;
  const note = shown.map((order) => order.note).filter(Boolean).join(" / ");
  return (
    <>
      <ul className="grid gap-2.5">
        {mergeLines(shown.flatMap((order) => order.lines)).map((line) => (
          <Row key={`${line.itemId}/${line.price}`} label={`${line.quantity} × ${line.name}`} amount={line.price * line.quantity} />
        ))}
      </ul>
      {note && (
        <p className="mt-4 border-t border-line pt-3 text-sm text-fg-muted">
          <span className="font-semibold text-fg">{copy.note} :</span> {note}
        </p>
      )}
      <p className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
        <span className="text-fg-muted">{copy.total}</span>
        <span className="font-display text-2xl font-bold tabular-nums">{formatPrice(sumOf(shown.flatMap((order) => order.lines)))}</span>
      </p>
    </>
  );
}

/** Ce que le client voit de l'addition : sa part, le total de la table, et le détail s'il le demande. */
export function Bill({ tab, orders, me, copy }: { tab: Tab | null; orders: Order[]; me: string | null; copy: TrackerCopy }) {
  const people = tab ? ranked(tab) : [];
  const [parts, setParts] = useState(Math.max(2, people.length));
  const box = "rounded-lg border border-line bg-surface-raised p-5";
  if (!tab || people.length < 2) {
    return (
      <div className={box}>
        <Simple orders={orders} copy={copy} />
      </div>
    );
  }

  const due = orders.filter(isDue);
  const lines = due.flatMap((order) => order.lines);
  const total = sumOf(lines);
  const words = { person: copy.person, shared: copy.shared };
  const mine = me && tab.guests[me] ? guestsOf(tab, tab.guests[me].device) : [];
  const common = mergeLines(lines.filter((line) => !line.who || !tab.guests[line.who]));
  const share = shares(tab, orders)
    .filter((part) => mine.includes(part.key))
    .reduce((sum, part) => sum + part.sum, 0);

  return (
    <div className={box}>
      {mine.length > 0 && (
        <>
          <p className="flex items-baseline justify-between">
            <span className="font-semibold">{copy.myShare}</span>
            <span className="font-display text-2xl font-bold tabular-nums">{formatPrice(share)}</span>
          </p>
          <ul className="mt-3 grid gap-1.5 text-sm text-fg-muted">
            {mine.flatMap((key) =>
              mergeLines(lines.filter((line) => line.who === key)).map((line) => (
                <Row
                  key={`${key}/${line.itemId}/${line.price}`}
                  label={`${line.quantity} × ${line.name}${key === me ? "" : ` (${guestName(tab, key, words)})`}`}
                  amount={line.price * line.quantity}
                />
              )),
            )}
            {common.map((line) => (
              <Row
                key={`${SHARED}/${line.itemId}/${line.price}`}
                label={`${line.quantity} × ${line.name}, ${copy.divided(people.length)}`}
                amount={Math.round((line.price * line.quantity * mine.length) / people.length)}
              />
            ))}
          </ul>
        </>
      )}
      <p className={`flex items-baseline justify-between ${mine.length > 0 ? "mt-4 border-t border-line pt-4" : ""}`}>
        <span className="text-fg-muted">{copy.wholeTable}</span>
        <span className="font-display text-xl font-bold tabular-nums">{formatPrice(total)}</span>
      </p>

      <details className="mt-3">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4">{copy.detail}</summary>
        <ul className="mt-2 grid gap-1.5 text-sm">
          {[...people.map(([key]) => key), SHARED].map((key) => {
            const theirs = mergeLines(lines.filter((line) => (key === SHARED ? !line.who || !tab.guests[line.who] : line.who === key)));
            if (theirs.length === 0) return null;
            return (
              <li key={key}>
                <p className="mt-1.5 font-semibold">{key === me ? copy.meTitle : guestName(tab, key, words)}</p>
                <ul className="text-fg-muted">
                  {theirs.map((line) => (
                    <Row key={`${line.itemId}/${line.price}`} label={`${line.quantity} × ${line.name}`} amount={line.price * line.quantity} />
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
        {/* Le seul endroit où un nombre de personnes sert : diviser l'addition. */}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3 text-sm">
          <span className="flex items-center gap-1.5">
            {copy.equal}
            <button
              type="button"
              onClick={() => setParts((count) => Math.max(2, count - 1))}
              aria-label={copy.fewer}
              className="grid size-11 place-items-center rounded-md border border-line-strong"
            >
              <Minus aria-hidden="true" className="size-4" />
            </button>
            <span className="w-6 text-center font-semibold tabular-nums">{parts}</span>
            <button
              type="button"
              onClick={() => setParts((count) => Math.min(50, count + 1))}
              aria-label={copy.more}
              className="grid size-11 place-items-center rounded-md border border-line-strong"
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          </span>
          <span className="text-right font-semibold tabular-nums">
            {formatPrice(equalShare(total, parts))} {copy.each}
          </span>
        </div>
      </details>
    </div>
  );
}
