"use client";

import { useState } from "react";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatPrice } from "@/lib/utils/format";
import { whatsappLink } from "@/lib/utils/phone";
import type { TemplateItem } from "@/templates/types";
import type { Ordering } from "./menu-shell";
import type { ShellLabels } from "./shell-labels";
import { Stepper } from "./stepper";

interface LocalBasketProps {
  ordering: Ordering;
  lines: { item: TemplateItem; quantity: number }[];
  total: number;
  /** La remarque du client : elle survit à la fermeture de la fenêtre. */
  note: string;
  labels: ShellLabels;
  onNote: (note: string) => void;
  onAdd: (itemId: string) => void;
  onRemove: (itemId: string) => void;
}

/** Le panier quand on n'est pas à une table : il reste sur le téléphone, et part en message WhatsApp. */
export function LocalBasket({ ordering, lines, total, note, labels, onNote, onAdd, onRemove }: LocalBasketProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const whatsapp = ordering.mode === "whatsapp";

  const send = () => {
    // Aperçu d'un modèle : rien n'est envoyé.
    if (ordering.mode !== "whatsapp") return setNotice(labels.previewNotice);
    const message = [
      labels.whatsappHello,
      ...lines.map((line) => `${line.quantity} × ${line.item.name}`),
      note.trim() ? `(${note.trim()})` : null,
      `${labels.total} : ${formatPrice(total)}`,
    ]
      .filter(Boolean)
      .join("\n");
    // Un simple compteur, pour les statistiques du gérant : la commande elle-même n'est pas enregistrée.
    navigator.sendBeacon?.(`/api/scan?slug=${encodeURIComponent(ordering.slug)}&kind=whatsapp`);
    window.location.assign(whatsappLink(ordering.whatsapp, message));
  };

  return (
    <>
      <DialogTitle>{labels.cartTitle}</DialogTitle>
      <DialogDescription>{whatsapp ? labels.cartHintWhatsapp : labels.cartHintTable}</DialogDescription>
      <ul className="grid gap-3 border-y border-line py-4">
        {lines.map(({ item, quantity }) => (
          <li key={item.id} className="flex items-center gap-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{item.name}</span>
              <span className="text-sm text-fg-muted tabular-nums">{formatPrice((item.price ?? 0) * quantity)}</span>
            </span>
            <Stepper labels={labels} name={item.name} quantity={quantity} onAdd={() => onAdd(item.id)} onRemove={() => onRemove(item.id)} />
          </li>
        ))}
      </ul>
      <label className="grid gap-1.5 text-sm font-semibold">
        {labels.note}
        <textarea
          value={note}
          onChange={(event) => onNote(event.target.value.slice(0, 200))}
          rows={2}
          placeholder={labels.notePlaceholder}
          className="rounded-md border border-line-strong bg-surface-raised px-3.5 py-2.5 text-base font-normal placeholder:text-fg-subtle focus-visible:border-fg focus-visible:outline-hidden"
        />
      </label>
      <p className="flex items-baseline justify-between">
        <span className="text-fg-muted">{labels.total}</span>
        <span className="font-display text-2xl font-bold tabular-nums">{formatPrice(total)}</span>
      </p>
      {notice && (
        <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm font-medium text-danger-text">
          {notice}
        </p>
      )}
      <button
        type="button"
        onClick={send}
        className="h-13 rounded-md bg-(--brand) [background:var(--button-fill,var(--brand))] px-4 text-base font-semibold text-(--button-ink,var(--on-brand)) transition-[filter] hover:brightness-105 active:translate-y-px"
      >
        {whatsapp ? labels.sendWhatsapp : labels.send}
      </button>
    </>
  );
}
