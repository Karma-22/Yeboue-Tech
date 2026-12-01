"use client";

import { useTransition } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, focusWindow } from "@/components/ui/dialog";
import type { TabHint } from "@/lib/orders/tab";
import { fill, type TableLabels } from "../shell-labels";

/** « Koffi, Awa, 4 plats commandés » : de quoi reconnaître ses amis. */
function describe(hint: TabHint, labels: TableLabels): string {
  const plural = (pair: [string, string], n: number) => fill(pair[n > 1 ? 1 : 0], { n });
  const who = hint.names.length > 0 ? hint.names.join(", ") : hint.people > 0 ? plural(labels.people, hint.people) : "";
  return [who, hint.dishes > 0 ? plural(labels.dishes, hint.dishes) : ""].filter(Boolean).join(", ");
}

/**
 * « Êtes-vous avec eux ? ». La question ne se pose que si l'erreur coûterait de
 * l'argent : quelque chose est déjà parti à cette table, ou il y a deux additions.
 */
export function TableAsk({
  open,
  hints,
  labels,
  style,
  onAnswer,
  onClose,
}: {
  open: boolean;
  hints: TabHint[];
  labels: TableLabels;
  style: React.CSSProperties;
  /** L'addition rejointe, ou « new ». */
  onAnswer: (choice: string) => Promise<void>;
  onClose: () => void;
}) {
  const [pending, start] = useTransition();
  const answer = (choice: string) => start(() => onAnswer(choice));
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent data-theme="light" style={style} onOpenAutoFocus={focusWindow} className="gap-3">
        <DialogTitle>{labels.askTitle}</DialogTitle>
        <DialogDescription className="mb-1">{labels.askBody}</DialogDescription>
        {hints.map((hint) => (
          <button
            key={hint.id}
            type="button"
            disabled={pending}
            onClick={() => answer(hint.id)}
            className="rounded-md border border-line-strong px-4 py-3 text-left font-semibold disabled:opacity-60"
          >
            {labels.askYes}
            <span className="block text-sm font-normal text-fg-muted">{describe(hint, labels)}</span>
          </button>
        ))}
        <button
          type="button"
          disabled={pending}
          onClick={() => answer("new")}
          className="min-h-13 rounded-md bg-(--brand) [background:var(--button-fill,var(--brand))] px-4 text-left font-semibold text-(--button-ink,var(--on-brand)) disabled:opacity-60"
        >
          {labels.askNo}
        </button>
      </DialogContent>
    </Dialog>
  );
}
