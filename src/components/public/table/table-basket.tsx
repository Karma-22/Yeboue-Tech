"use client";

import { useEffect, useState, useTransition } from "react";
import { UserPlus } from "lucide-react";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { draftLines, guestName, guestsOf, MAX_NOTE, ranked, SHARED, stillChoosing } from "@/lib/orders/tab";
import { lastName, setLastName } from "@/lib/public/memory";
import type { SendOutcome } from "@/lib/public/table-store";
import { formatPrice } from "@/lib/utils/format";
import type { TemplateItem } from "@/templates/types";
import { fill, type ShellLabels } from "../shell-labels";
import { Stepper } from "../stepper";
import { GuestDot, NameForm } from "./pieces";
import { listNames, words, type Table } from "./use-table";

interface TableBasketProps {
  table: Table;
  items: Map<string, TemplateItem>;
  labels: ShellLabels;
  /** La commande est partie : l'adresse de suivi à ouvrir. */
  onSent: (outcome: Extract<SendOutcome, { ok: true }>) => void;
  /** Un ami sans téléphone vient d'être ajouté : les plats suivants sont pour lui. */
  onFriend: (who: string) => void;
  /** Il faut d'abord répondre à « Êtes-vous avec eux ? ». */
  onAsk: () => void;
}

/** Le panier de la table, dans sa fenêtre : ce que chacun a pris, le total, et un seul envoi. */
export function TableBasket({ table, items, labels, onSent, onFriend, onAsk }: TableBasketProps) {
  const { store, state } = table;
  const { tab, me } = state;
  const t = labels.table;
  const [note, setNote] = useState<string | null>(null);
  const [form, setForm] = useState<"name" | "friend" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [now, setNow] = useState(0);
  const [sending, startSending] = useTransition();

  // Sans écoute en direct, on relit le panier des autres en ouvrant le sien.
  useEffect(() => {
    if (!store.get().live) void store.look();
  }, [store]);

  // Tant que l'alerte est ouverte, on regarde si quelqu'un choisit toujours.
  useEffect(() => {
    if (!asking) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [asking]);

  const people = ranked(tab);
  const many = people.length > 1;
  const mine = guestsOf(tab, tab.guests[me]?.device ?? "");
  const lines = draftLines(tab.draft).filter((line) => items.has(line.itemId));
  const priceOf = (itemId: string) => items.get(itemId)?.price ?? 0;
  const sum = (list: typeof lines) => list.reduce((total, line) => total + priceOf(line.itemId) * line.quantity, 0);
  // Soi d'abord, puis ses amis sans téléphone, les autres, et enfin ce qui est à partager.
  const order = [me, ...mine.filter((key) => key !== me), ...people.map(([key]) => key).filter((key) => !mine.includes(key)), SHARED];
  const parts = order
    .map((who) => ({ who, lines: lines.filter((line) => line.who === who) }))
    .filter((part) => part.lines.length > 0 || (many && part.who === me));

  const device = tab.guests[me]?.device ?? "";
  const late = asking ? stillChoosing(tab, device, now + state.skew) : [];
  const warning = [
    { keys: late.filter((guest) => guest.busy).map((guest) => guest.key), text: t.busy },
    { keys: late.filter((guest) => !guest.busy).map((guest) => guest.key), text: t.empty },
  ]
    .filter(({ keys }) => keys.length > 0)
    .map(({ keys, text }) => fill(text[keys.length > 1 ? 1 : 0], { names: listNames(tab, keys, t) }))
    .join(" ");

  const problem = (outcome: Extract<SendOutcome, { ok: false }>): string => {
    if (outcome.problem === "lost") return labels.error;
    if (outcome.problem === "ask") return "";
    const name = (outcome.itemId && items.get(outcome.itemId)?.name) || labels.unknownItem;
    return labels.problems[outcome.problem].replace("{item}", name);
  };

  const send = (force: boolean) => {
    setError(null);
    const at = Date.now();
    if (!force && stillChoosing(tab, device, at + state.skew).length > 0) {
      setNow(at);
      setAsking(true);
      return;
    }
    setAsking(false);
    startSending(async () => {
      const outcome = await store.send();
      if (outcome.ok) {
        setNote(null);
        onSent(outcome);
        return;
      }
      if (outcome.problem === "ask") onAsk();
      else if (outcome.problem === "already") {
        const by = store.get().tab.sentBy;
        setError(by ? fill(t.justSent, { name: guestName(store.get().tab, by, words(t)) }) : labels.problems.already);
      } else setError(problem(outcome));
    });
  };

  return (
    <>
      <DialogTitle>{many ? t.cart : labels.cartTitle}</DialogTitle>
      <DialogDescription>{many ? t.hint : labels.cartHintTable}</DialogDescription>

      {tab.returned && (
        <p role="status" className="rounded-md bg-warning-soft px-4 py-3 text-sm font-medium text-warning-text">
          {tab.returned.by === "guest" ? t.cancelled : tab.returned.reason ? fill(t.refusedWhy, { reason: tab.returned.reason }) : t.refused}
        </p>
      )}
      {state.offline && (
        <p role="status" className="rounded-md bg-warning-soft px-4 py-3 text-sm font-medium text-warning-text">
          {t.offline}
        </p>
      )}

      <div className="grid gap-5 border-y border-line py-4">
        {parts.map((part) => (
          <section key={part.who} className="grid gap-3">
            {many && (
              <div className="flex items-center gap-2.5">
                <GuestDot tab={tab} who={part.who} />
                <h3 className="min-w-0 flex-1 truncate font-semibold">
                  {part.who === me ? t.meTitle : guestName(tab, part.who, words(t))}
                  {tab.guests[part.who]?.friend && <span className="font-normal text-fg-muted"> ({t.noPhone})</span>}
                </h3>
                {part.who === me && tab.guests[me]?.name === "" && form !== "name" && (
                  <button type="button" onClick={() => setForm("name")} className="min-h-9 text-sm font-semibold underline underline-offset-4">
                    {t.myName}
                  </button>
                )}
                <span className="shrink-0 text-sm text-fg-muted tabular-nums">{formatPrice(sum(part.lines))}</span>
              </div>
            )}
            {part.who === me && form === "name" && (
              <NameForm
                placeholder={t.namePlaceholder}
                submit={t.nameSave}
                initial={lastName()}
                onSubmit={(name) => {
                  store.setName(me, name);
                  setLastName(name);
                  setForm(null);
                }}
              />
            )}
            {part.lines.length === 0 ? (
              <p className="text-sm text-fg-muted">{t.nothing}</p>
            ) : (
              <ul className="grid gap-3">
                {part.lines.map((line) => {
                  const item = items.get(line.itemId)!;
                  return (
                    <li key={line.itemId} className="flex items-center gap-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{item.name}</span>
                        <span className="text-sm text-fg-muted tabular-nums">{formatPrice(priceOf(item.id) * line.quantity)}</span>
                      </span>
                      <Stepper
                        labels={labels}
                        name={item.name}
                        quantity={line.quantity}
                        onAdd={() => store.setLine(line.who, line.itemId, line.quantity + 1)}
                        onRemove={() => store.setLine(line.who, line.itemId, line.quantity - 1)}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
            {part.who !== me && tab.notes[part.who] && <p className="text-sm text-fg-muted">« {tab.notes[part.who]} »</p>}
          </section>
        ))}
      </div>

      {form === "friend" ? (
        <NameForm
          placeholder={t.friendPlaceholder}
          submit={t.friendAdd}
          onSubmit={(name) => {
            setForm(null);
            onFriend(store.addFriend(name));
          }}
        />
      ) : (
        <button type="button" onClick={() => setForm("friend")} className="flex min-h-11 items-center gap-2.5 text-left font-semibold underline underline-offset-4">
          <UserPlus aria-hidden="true" className="size-5 shrink-0" />
          {t.friend}
        </button>
      )}

      <label className="grid gap-1.5 text-sm font-semibold">
        {labels.note}
        <textarea
          value={note ?? tab.notes[me] ?? ""}
          onChange={(event) => {
            const text = event.target.value.slice(0, MAX_NOTE);
            setNote(text);
            store.setNote(text);
          }}
          onBlur={() => setNote(null)}
          rows={2}
          placeholder={labels.notePlaceholder}
          className="rounded-md border border-line-strong bg-surface-raised px-3.5 py-2.5 text-base font-normal placeholder:text-fg-subtle focus-visible:border-fg focus-visible:outline-hidden"
        />
      </label>

      <p className="flex items-baseline justify-between">
        <span className="text-fg-muted">{labels.total}</span>
        <span className="font-display text-2xl font-bold tabular-nums">{formatPrice(sum(lines))}</span>
      </p>

      {error && (
        <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm font-medium text-danger-text">
          {error}
        </p>
      )}

      {warning ? (
        <div role="alert" className="grid gap-2">
          <p className="rounded-md bg-warning-soft px-4 py-3 font-medium text-warning-text">{warning}</p>
          <button
            type="button"
            onClick={() => setAsking(false)}
            className="h-13 rounded-md bg-(--brand) [background:var(--button-fill,var(--brand))] px-4 text-base font-semibold text-(--button-ink,var(--on-brand)) active:translate-y-px"
          >
            {t.wait}
          </button>
          <button type="button" onClick={() => send(true)} className="h-13 rounded-md border border-line-strong px-4 text-base font-semibold">
            {t.sendAnyway}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => send(false)}
          disabled={sending || lines.length === 0}
          className="h-13 rounded-md bg-(--brand) [background:var(--button-fill,var(--brand))] px-4 text-base font-semibold text-(--button-ink,var(--on-brand)) transition-[filter] hover:brightness-105 active:translate-y-px disabled:opacity-60"
        >
          {sending ? labels.sending : many ? t.send : labels.send}
        </button>
      )}
    </>
  );
}
