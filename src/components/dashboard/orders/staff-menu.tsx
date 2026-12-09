"use client";

import { useState, useTransition } from "react";
import { Minus, Plus, Search } from "lucide-react";
import { addToTable } from "@/app/app/[estId]/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, focusWindow } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Order, Tab } from "@/lib/db/types";
import { guestName, isAlive, ranked } from "@/lib/orders/tab";
import { cn } from "@/lib/utils/cn";
import { formatPrice } from "@/lib/utils/format";
import { randomId } from "@/lib/utils/id";

/*
 * Ce qui est commandé de vive voix : « + Ajouter » sur une addition, « + Table »
 * pour une table où personne n'a scanné (ARCHITECTURE.md §6.6). Sans cela, le
 * total d'une table serait faux dès qu'un client appelle le serveur.
 */

export interface StaffMenu {
  tables: { id: string; label: string; number: number }[];
  categories: { id: string; name: string; items: { id: string; name: string; price: number; available: boolean }[] }[];
}

/** Où ajouter : une addition ouverte, ou une nouvelle à cette table. */
export interface Target {
  tableId: string;
  tabId: string | null;
  label: string;
}

/** Pour chercher sans se soucier des accents ni des majuscules. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

interface AddDialogProps {
  establishmentId: string;
  menu: StaffMenu;
  target: Target;
  onClose: () => void;
  onAdded: (order: Order, tab: Tab) => void;
}

/** La carte, pour le serveur : toucher un plat l'ajoute, le bouton du bas envoie tout. */
export function AddDialog({ establishmentId, menu, target, onClose, onAdded }: AddDialogProps) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Le numéro de ce geste : si la réponse se perd et qu'on retouche, rien n'est ajouté deux fois.
  const [requestId] = useState(randomId);
  const [pending, start] = useTransition();

  const items = menu.categories.flatMap((category) => category.items);
  const chosen = items.filter((item) => cart[item.id] > 0);
  const count = chosen.reduce((sum, item) => sum + cart[item.id], 0);
  const total = chosen.reduce((sum, item) => sum + item.price * cart[item.id], 0);
  const change = (id: string, by: number) => setCart((current) => ({ ...current, [id]: Math.max(0, Math.min(50, (current[id] ?? 0) + by)) }));
  const shown = menu.categories
    .map((category) => ({ ...category, items: category.items.filter((item) => plain(item.name).includes(plain(query.trim()))) }))
    .filter((category) => category.items.length > 0);

  const submit = () =>
    start(async () => {
      const result = await addToTable(establishmentId, {
        tableId: target.tableId,
        tabId: target.tabId,
        requestId,
        cart: chosen.map((item) => ({ itemId: item.id, quantity: cart[item.id] })),
      }).catch(() => null);
      if (!result) setError("Le serveur n'a pas répondu : Internet a peut-être coupé. Réessayez, rien ne sera ajouté deux fois.");
      else if (!result.ok || !result.order || !result.tab) setError(result.message ?? "Cela n'a pas fonctionné.");
      else onAdded(result.order, result.tab);
    });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onOpenAutoFocus={focusWindow} className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 pb-0 sm:max-w-lg sm:pb-0">
        <div className="grid gap-3 border-b border-line p-5 pb-4">
          <DialogTitle>{target.label}</DialogTitle>
          <DialogDescription>Ce que les clients commandent de vive voix. C&apos;est accepté d&apos;office, sur la même addition.</DialogDescription>
          <label className="relative block">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-fg-muted" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Chercher un plat" aria-label="Chercher un plat" className="pl-10" />
          </label>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
          {shown.length === 0 && <p className="py-8 text-center text-fg-muted">Aucun plat ne porte ce nom.</p>}
          {shown.map((category) => (
            <section key={category.id}>
              <h3 className="sticky top-0 bg-surface-raised pt-4 pb-1.5 text-sm font-semibold text-fg-muted">{category.name}</h3>
              <ul className="divide-y divide-line">
                {category.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-2">
                    {/* Le prix sous le nom : sur un petit téléphone, le nom garde toute la place et ne se coupe pas. */}
                    <button
                      type="button"
                      disabled={!item.available}
                      onClick={() => change(item.id, 1)}
                      className="flex min-h-14 min-w-0 flex-1 flex-col justify-center py-1.5 text-left disabled:opacity-45"
                    >
                      <span className={cn("line-clamp-2 break-words", cart[item.id] > 0 && "font-semibold")}>{item.name}</span>
                      <span className="text-sm text-fg-muted tabular-nums">
                        {formatPrice(item.price)}
                        {!item.available && ", en rupture"}
                      </span>
                    </button>
                    {cart[item.id] > 0 ? (
                      <span className="flex shrink-0 items-center">
                        <button
                          type="button"
                          onClick={() => change(item.id, -1)}
                          aria-label={`Retirer : ${item.name}`}
                          className="grid size-11 place-items-center rounded-md border border-line-strong"
                        >
                          <Minus aria-hidden="true" className="size-4" />
                        </button>
                        <span className="w-7 text-center font-display text-lg font-bold tabular-nums" aria-live="polite">
                          {cart[item.id]}
                        </span>
                      </span>
                    ) : null}
                    <button
                      type="button"
                      disabled={!item.available}
                      onClick={() => change(item.id, 1)}
                      aria-label={`Ajouter : ${item.name}`}
                      className="grid size-11 shrink-0 place-items-center rounded-md border border-line-strong disabled:opacity-45"
                    >
                      <Plus aria-hidden="true" className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="grid gap-3 border-t border-line p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {error && (
            <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm font-medium text-danger-text">
              {error}
            </p>
          )}
          <Button size="lg" block loading={pending} disabled={count === 0} onClick={submit}>
            {count === 0 ? "Choisissez un plat" : `Ajouter ${count} plat${count > 1 ? "s" : ""}, ${formatPrice(total)}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const words = { person: (rank: number) => `Personne ${rank}`, shared: "à partager" };

/** « + Table » : choisir une table. Occupée, on demande s'il faut ajouter à l'addition ou en ouvrir une autre. */
export function TableDialog({ menu, tabs, now, onPick, onClose }: { menu: StaffMenu; tabs: Tab[]; now: number; onPick: (target: Target) => void; onClose: () => void }) {
  const [asked, setAsked] = useState<StaffMenu["tables"][number] | null>(null);
  const openAt = (tableId: string) => tabs.filter((tab) => tab.tableId === tableId && isAlive(tab, now) && tab.total > 0);
  // « Salle — Table 4 » : la zone, puis la table.
  const zones = new Map<string, StaffMenu["tables"]>();
  for (const table of menu.tables) {
    const zone = table.label.split(" — ")[0];
    zones.set(zone, [...(zones.get(zone) ?? []), table]);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogTitle>{asked ? asked.label : "Quelle table ?"}</DialogTitle>
        <DialogDescription>
          {asked ? "Une addition est déjà ouverte ici." : "Pour prendre une commande de vive voix, même si personne n'a de téléphone."}
        </DialogDescription>
        {asked ? (
          <div className="grid gap-2">
            {openAt(asked.id).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onPick({ tableId: asked.id, tabId: tab.id, label: tab.label })}
                className="rounded-md border border-line-strong px-4 py-3 text-left font-semibold hover:border-fg"
              >
                Ajouter à « {tab.label} »
                <span className="block text-sm font-normal text-fg-muted">
                  {[ranked(tab).map(([key]) => guestName(tab, key, words)).join(", "), formatPrice(tab.total)].filter(Boolean).join(", ")}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => onPick({ tableId: asked.id, tabId: null, label: asked.label })}
              className="min-h-13 rounded-md border border-line-strong px-4 text-left font-semibold hover:border-fg"
            >
              Ouvrir une autre addition
            </button>
          </div>
        ) : (
          <div className="grid gap-5">
            {[...zones].map(([zone, tables]) => (
              <section key={zone}>
                <h3 className="mb-2 text-sm font-semibold text-fg-muted">{zone}</h3>
                <ul className="flex flex-wrap gap-2">
                  {tables.map((table) => {
                    const busy = openAt(table.id).length > 0;
                    return (
                      <li key={table.id}>
                        <button
                          type="button"
                          onClick={() => (busy ? setAsked(table) : onPick({ tableId: table.id, tabId: null, label: table.label }))}
                          className={cn(
                            "grid h-12 min-w-12 place-items-center rounded-md border px-3 font-display text-lg font-bold tabular-nums",
                            busy ? "border-fg bg-fg text-surface" : "border-line-strong hover:border-fg",
                          )}
                          aria-label={busy ? `${table.label}, occupée` : table.label}
                        >
                          {table.number}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
            {menu.tables.length === 0 && <p className="text-fg-muted">Aucune table : créez-les dans « Tables et QR Codes ».</p>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
