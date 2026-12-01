"use client";

import type { Tab } from "@/lib/db/types";
import { guestName, guestsOf, MAX_NAME, SHARED } from "@/lib/orders/tab";
import { cn } from "@/lib/utils/cn";
import type { TableLabels } from "../shell-labels";
import { guestColor, words } from "./use-table";

/* Les petites pièces du panier de la table. */

/** La pastille d'une personne : l'initiale de son prénom, ou son numéro. */
export function GuestDot({ tab, who, className }: { tab: Tab; who: string; className?: string }) {
  const guest = tab.guests[who];
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: guestColor(tab, who) }}
      className={cn("grid size-6 shrink-0 place-items-center rounded-full font-sans text-xs font-bold text-white", className)}
    >
      {guest ? (guest.name ? [...guest.name][0].toUpperCase() : guest.rank) : "÷"}
    </span>
  );
}

/** « Pour : moi, à partager, Yao » : à qui va le prochain plat touché. N'apparaît qu'à plusieurs. */
export function WhoPicker({
  tab,
  me,
  who,
  labels,
  onPick,
  className,
}: {
  tab: Tab;
  me: string;
  who: string;
  labels: TableLabels;
  onPick: (who: string) => void;
  className?: string;
}) {
  const mine = guestsOf(tab, tab.guests[me]?.device ?? "");
  const choices = [me, SHARED, ...mine.filter((key) => key !== me)];
  return (
    <div role="radiogroup" aria-label={labels.forWhom} className={cn("flex items-center gap-1.5 overflow-x-auto", className)}>
      <span aria-hidden="true" className="shrink-0 pr-0.5 pl-1 text-sm text-fg-muted">
        {labels.forWhom}
      </span>
      {choices.map((key) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={who === key}
          onClick={() => onPick(key)}
          style={who === key ? { backgroundColor: guestColor(tab, key), borderColor: guestColor(tab, key) } : undefined}
          className={cn(
            "h-11 shrink-0 rounded-md border px-3.5 text-[0.9375rem] font-semibold transition-colors",
            who === key ? "text-white" : "border-line-strong bg-surface-raised",
          )}
        >
          {key === me ? labels.me : key === SHARED ? labels.shared : guestName(tab, key, words(labels))}
        </button>
      ))}
    </div>
  );
}

/** Un prénom à écrire, et son bouton. Le clavier ne s'ouvre que parce qu'on l'a demandé. */
export function NameForm({
  placeholder,
  submit,
  initial = "",
  required = false,
  onSubmit,
}: {
  placeholder: string;
  submit: string;
  initial?: string;
  required?: boolean;
  onSubmit: (name: string) => void;
}) {
  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const name = String(new FormData(event.currentTarget).get("prenom") ?? "").trim();
        if (name || !required) onSubmit(name);
      }}
    >
      <input
        name="prenom"
        defaultValue={initial}
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={MAX_NAME}
        autoComplete="given-name"
        autoFocus
        enterKeyHint="done"
        className="h-12 min-w-0 flex-1 rounded-md border border-line-strong bg-surface-raised px-3.5 text-base text-fg placeholder:text-fg-subtle focus-visible:border-fg focus-visible:outline-hidden"
      />
      <button type="submit" className="h-12 shrink-0 rounded-md bg-fg px-4 font-semibold text-surface">
        {submit}
      </button>
    </form>
  );
}
