"use client";

import { Minus, Plus } from "lucide-react";
import type { ShellLabels } from "./shell-labels";

/** « − 2 + » : la quantité d'un article. */
export function Stepper({
  labels,
  name,
  quantity,
  onAdd,
  onRemove,
}: {
  labels: ShellLabels;
  /** L'article, pour les lecteurs d'écran. */
  name: string;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
}) {
  return (
    <span className="flex h-12 shrink-0 items-center rounded-md border border-line-strong">
      <button
        type="button"
        onClick={onRemove}
        disabled={quantity === 0}
        aria-label={`${labels.remove} : ${name}`}
        className="grid h-full w-11 place-items-center rounded-l-md disabled:opacity-30"
      >
        <Minus aria-hidden="true" className="size-4" />
      </button>
      <span className="w-6 text-center font-semibold tabular-nums">{quantity}</span>
      <button
        type="button"
        onClick={onAdd}
        aria-label={`${labels.add} : ${name}`}
        className="grid h-full w-11 place-items-center rounded-r-md"
      >
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </span>
  );
}
