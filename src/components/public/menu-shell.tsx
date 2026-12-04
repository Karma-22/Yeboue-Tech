"use client";

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Plus, ShoppingBag, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, focusWindow } from "@/components/ui/dialog";
import type { TemplateId } from "@/config/templates";
import { MAX_QUANTITY } from "@/lib/orders/rules";
import { draftLines, guestName, SHARED } from "@/lib/orders/tab";
import { currentOrder, setCurrentOrder, watchMemory } from "@/lib/public/memory";
import { useLivePreview } from "@/lib/theme/live-preview";
import { themeStyle } from "@/lib/theme/style";
import type { PageTheme } from "@/lib/theme/types";
import { ThemeFonts } from "@/templates/kit/theme-fonts";
import { cn } from "@/lib/utils/cn";
import { formatPrice } from "@/lib/utils/format";
import type { TemplateItem } from "@/templates/types";
import { LocalBasket } from "./local-basket";
import { fill, type ShellLabels } from "./shell-labels";
import { Stepper } from "./stepper";
import { WhoPicker } from "./table/pieces";
import { TableAsk } from "./table/table-ask";
import { TableBasket } from "./table/table-basket";
import { TablePanel } from "./table/table-panel";
import { useTable, words } from "./table/use-table";

/*
 * Ce qui est commun à tous les modèles de page (ARCHITECTURE.md §10) : la fiche
 * d'un article, le panier et l'envoi de la commande. Les modèles ne dessinent
 * que la page ; ils ouvrent une fiche ou ajoutent au panier par `ItemTrigger`
 * et `QuickAdd`.
 *
 * À une table, le panier est celui de toute la table (`table/`) ; ailleurs, il
 * reste sur le téléphone.
 */

/** Comment le client peut commander sur cette page. */
export type Ordering =
  /** Depuis une table : la commande part au comptoir. `tableRef` est ce qui suit `/t/` dans l'adresse du QR Code. */
  | { mode: "table"; slug: string; tableRef: string; /** Ce qui suit l'adresse du suivi : « ?lang=en », ou rien. */ query: string }
  /** À emporter : le panier devient un message WhatsApp. */
  | { mode: "whatsapp"; slug: string; whatsapp: string }
  /** Aperçu d'un modèle : le panier fonctionne, rien n'est envoyé. */
  | { mode: "preview" }
  /** Consultation seule. */
  | { mode: "none" };

interface MenuContextValue {
  canOrder: boolean;
  addLabel: string;
  quantity: (itemId: string) => number;
  add: (itemId: string) => void;
  remove: (itemId: string) => void;
  open: (item: TemplateItem) => void;
  /** Le nombre d'articles au panier, et leur total en FCFA. */
  count: number;
  total: number;
}

const MenuContext = createContext<MenuContextValue | null>(null);

function useMenu(): MenuContextValue {
  const value = useContext(MenuContext);
  if (!value) throw new Error("ItemTrigger et QuickAdd doivent être placés dans un MenuShell.");
  return value;
}

/** L'état du panier, pour un modèle qui veut le montrer à sa façon (l'aiguille d'une balance, un compteur). */
export function useCart(): { canOrder: boolean; count: number; total: number } {
  const { canOrder, count, total } = useMenu();
  return { canOrder, count, total };
}

const EMPTY: Record<string, number> = {};

/** Un article peut-il aller dans le panier ? Il lui faut un prix, et ne pas être en rupture. */
function orderable(item: TemplateItem): boolean {
  return item.available && item.price !== null;
}

interface MenuShellProps {
  template: TemplateId;
  /** La couleur choisie par le gérant. */
  accent: string;
  /** Ses couleurs libres, ses dégradés et ses polices. */
  theme: PageTheme | null;
  ordering: Ordering;
  /** Tous les articles de la page, pour retrouver ceux du panier. */
  items: TemplateItem[];
  labels: ShellLabels;
  /** Fermé, ou en pause : dit au-dessus de la carte quand les commandes reprennent. */
  closedNotice?: string | null;
  className?: string;
  children: React.ReactNode;
}

export function MenuShell({ template, accent, theme, ordering, items, labels, closedNotice = null, className, children }: MenuShellProps) {
  const router = useRouter();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [openItem, setOpenItem] = useState<TemplateItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [askLater, setAskLater] = useState(false);
  const [note, setNote] = useState("");
  const canOrder = ordering.mode !== "none";
  const slug = ordering.mode === "table" ? ordering.slug : null;
  const query = ordering.mode === "table" ? ordering.query : "";
  const followed = useSyncExternalStore(watchMemory, () => (slug ? currentOrder(slug) : null), () => null);

  // À une table : le panier partagé, et la personne pour qui est le prochain plat touché.
  const table = useTable(ordering.mode === "table" ? { slug: ordering.slug, ref: ordering.tableRef } : null);
  const [picked, setPicked] = useState<string | null>(null);
  const state = table?.state;
  const store = table?.store;
  const who = !state ? "" : picked && (picked === SHARED || state.tab.guests[picked]) ? picked : state.me;
  const many = state ? Object.keys(state.tab.guests).length > 1 : false;
  const bag = state ? (state.tab.draft[who] ?? EMPTY) : cart;

  // Cette table a une commande en cours : la carte montre le chemin pour la suivre. Payée, il n'y a plus rien à suivre.
  const tabId = state?.phase === "in" && state.tab.orders.length > 0 && state.tab.total > 0 ? state.tab.id : null;
  const paid = state?.phase === "paid";
  useEffect(() => {
    if (slug && tabId) setCurrentOrder(slug, tabId);
  }, [slug, tabId]);
  useEffect(() => {
    if (slug && paid) setCurrentOrder(slug, null);
  }, [slug, paid]);

  // La nouvelle (« Awa a envoyé la commande ») reste le temps d'être lue.
  const news = state?.news ?? null;
  useEffect(() => {
    if (!news || !store) return;
    const timer = window.setTimeout(() => store.clearNews(), 12_000);
    return () => window.clearTimeout(timer);
  }, [news, store]);

  // Dans l'écran Apparence, l'aperçu suit les réglages en direct.
  const live = useLivePreview(ordering.mode === "preview");
  const shownAccent = live?.accent ?? accent;
  const shownTheme = live ? live.theme : theme;
  // Les fenêtres s'ouvrent hors de la page : elles reçoivent les couleurs et les polices à part.
  const vars = useMemo(
    () =>
      ({
        ...themeStyle(template, shownAccent, shownTheme),
        fontFamily: "var(--text-font, var(--font-hanken)), system-ui, sans-serif",
        // Une police choisie qui n'a pas de gras n'en reçoit pas un faux, dessiné par le navigateur.
        ...(shownTheme?.fonts.title || shownTheme?.fonts.text ? { fontSynthesis: "none" } : {}),
      }) as React.CSSProperties,
    [template, shownAccent, shownTheme],
  );

  const byId = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  // Tout le panier : celui de la table entière, ou celui du téléphone.
  const draft = state ? state.tab.draft : null;
  const { lines, count, total } = useMemo(() => {
    const entries = draft ? draftLines(draft) : Object.entries(cart).map(([itemId, quantity]) => ({ itemId, quantity }));
    const known = entries
      .map(({ itemId, quantity }) => ({ item: byId.get(itemId), quantity }))
      .filter((line): line is { item: TemplateItem; quantity: number } => line.item !== undefined && line.quantity > 0);
    return {
      lines: known,
      count: known.reduce((sum, line) => sum + line.quantity, 0),
      total: known.reduce((sum, line) => sum + (line.item.price ?? 0) * line.quantity, 0),
    };
  }, [draft, cart, byId]);

  const context = useMemo<MenuContextValue>(
    () => ({
      canOrder,
      addLabel: labels.add,
      quantity: (itemId) => bag[itemId] ?? 0,
      add: (itemId) =>
        store
          ? store.setLine(who, itemId, Math.min((store.get().tab.draft[who]?.[itemId] ?? 0) + 1, MAX_QUANTITY))
          : setCart((current) => ({ ...current, [itemId]: Math.min((current[itemId] ?? 0) + 1, MAX_QUANTITY) })),
      remove: (itemId) => {
        if (store) return store.setLine(who, itemId, (store.get().tab.draft[who]?.[itemId] ?? 0) - 1);
        setCart((current) => {
          const next = { ...current, [itemId]: (current[itemId] ?? 0) - 1 };
          if (next[itemId] <= 0) delete next[itemId];
          return next;
        });
      },
      open: setOpenItem,
      count,
      total,
    }),
    [canOrder, bag, store, who, labels.add, count, total],
  );

  const [farewell, setFarewell] = useState<string | null>(null);
  const asking = state?.phase === "asking";
  // Ce qui vient de se passer sans que ce téléphone y soit pour rien.
  const notice =
    state?.phase === "paid"
      ? farewell === state.tab.id
        ? null
        : labels.table.paid
      : news?.kind === "sent"
        ? fill(labels.table.sentBy, { name: guestName(state!.tab, news.by, words(labels.table)) })
        : news?.kind === "returned"
          ? labels.table.returned
          : null;

  return (
    <MenuContext.Provider value={context}>
      <div style={vars} className={className}>
        {live && <ThemeFonts template={template} theme={live.theme} />}
        {closedNotice && (
          <p role="status" className="relative z-40 px-5 py-3 text-center font-sans text-[0.9375rem] font-semibold [background:var(--button-fill,var(--brand))] text-(--button-ink,var(--on-brand))">
            {closedNotice}
          </p>
        )}
        {children}

        {/* La barre du panier, collée en bas dès qu'il contient quelque chose */}
        <div
          className={cn(
            "pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-[translate,opacity] duration-300 ease-emphasized",
            count > 0 ? "translate-y-0 opacity-100" : "translate-y-full opacity-0",
          )}
        >
          <button
            type="button"
            onClick={() => (asking ? setAskLater(false) : setCartOpen(true))}
            tabIndex={count > 0 ? 0 : -1}
            aria-hidden={count === 0}
            className="pointer-events-auto flex h-14 w-full max-w-md items-center justify-between gap-3 rounded-lg bg-(--brand) [background:var(--button-fill,var(--brand))] px-5 font-sans font-semibold text-(--button-ink,var(--on-brand)) shadow-lg ring-1 ring-black/10 active:translate-y-px"
          >
            <span className="flex items-center gap-2.5">
              <ShoppingBag aria-hidden="true" className="size-5" />
              {many ? labels.table.cart : labels.viewCart}
              <span className="grid size-6 place-items-center rounded-full bg-(--on-brand) text-xs text-(--brand) tabular-nums">
                {count}
              </span>
            </span>
            <span className="tabular-nums">{formatPrice(total)}</span>
          </button>
        </div>
      </div>

      {/* Au-dessus de la barre : la nouvelle du moment, le chemin vers sa commande, et, à plusieurs, pour qui est le prochain plat */}
      {slug && table && (
        <div
          style={vars}
          className={cn(
            "pointer-events-none fixed inset-x-0 z-30 flex flex-col items-center gap-2 px-3 transition-[bottom] duration-300 ease-emphasized",
            count > 0 ? "bottom-[calc(5rem+env(safe-area-inset-bottom))]" : "bottom-[calc(0.75rem+env(safe-area-inset-bottom))]",
          )}
        >
          {notice && (
            <div
              role="status"
              data-theme="light"
              className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-lg bg-fg py-1.5 pr-1.5 pl-4 font-sans text-sm font-semibold text-surface shadow-lg"
            >
              <span className="min-w-0 flex-1 py-2">{notice}</span>
              {news?.kind === "returned" && (
                <button
                  type="button"
                  onClick={() => {
                    table.store.clearNews();
                    setCartOpen(true);
                  }}
                  className="h-11 shrink-0 rounded-md px-3 underline underline-offset-4"
                >
                  {labels.table.seeCart}
                </button>
              )}
              <button
                type="button"
                onClick={() => (paid ? setFarewell(table.state.tab.id) : table.store.clearNews())}
                aria-label={labels.table.close}
                className="grid size-11 shrink-0 place-items-center rounded-md"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          )}
          {followed && (
            <Link
              href={`/${slug}/commande/${followed}${query}`}
              prefetch={false}
              className="pointer-events-auto flex h-11 items-center gap-1.5 rounded-lg bg-(--surface-raised,#fff) px-4 font-sans text-sm font-semibold text-(--fg) shadow-lg ring-1 ring-(--line-strong)"
            >
              {many ? labels.table.follow : labels.follow}
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          )}
          <TablePanel table={table} who={who} labels={labels.table} onPick={setPicked} />
        </div>
      )}
      {/* Le bas de la page reste lisible au-dessus de ce bloc. */}
      {many && <div aria-hidden="true" style={vars} className="h-20 bg-(--page,var(--surface)) [background:var(--page-fill,var(--page,var(--surface)))]" />}

      {/* « Êtes-vous avec eux ? » */}
      {table && (
        <TableAsk
          open={asking === true && !askLater}
          hints={table.state.hints}
          labels={labels.table}
          style={vars}
          onAnswer={(choice) => table.store.join(choice)}
          onClose={() => setAskLater(true)}
        />
      )}

      {/* La fiche d'un article */}
      <Dialog open={openItem !== null} onOpenChange={(open) => !open && setOpenItem(null)}>
        {openItem && (
          <DialogContent data-theme="light" style={vars} className="gap-0 overflow-hidden p-0 pb-0 sm:max-w-lg sm:pb-0">
            {openItem.photo && (
              // Photo déjà réduite à l'envoi : pas besoin de l'optimiseur d'images.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={openItem.photo.large} alt="" className="aspect-4/3 w-full bg-surface-sunken object-cover" />
            )}
            <div className="grid gap-3 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6">
              <DialogTitle>{openItem.name}</DialogTitle>
              <DialogDescription className={cn("whitespace-pre-line", !openItem.description && "sr-only")}>
                {openItem.description || openItem.name}
              </DialogDescription>
              <p className="font-display text-xl font-bold tabular-nums">
                {openItem.price !== null ? formatPrice(openItem.price) : openItem.note}
              </p>
              {/* À plusieurs : pour qui est ce plat. */}
              {state && many && openItem.available && orderable(openItem) && (
                <WhoPicker tab={state.tab} me={state.me} who={who} labels={labels.table} onPick={setPicked} className="-mx-1" />
              )}
              {!openItem.available ? (
                <p className="rounded-md bg-surface-sunken px-4 py-3 text-sm font-semibold text-fg-muted">
                  {labels.soldOut}
                </p>
              ) : (
                canOrder &&
                orderable(openItem) && (
                  <div className="mt-2 flex items-center gap-3">
                    <Stepper
                      labels={labels}
                      name={openItem.name}
                      quantity={context.quantity(openItem.id)}
                      onAdd={() => context.add(openItem.id)}
                      onRemove={() => context.remove(openItem.id)}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (context.quantity(openItem.id) === 0) context.add(openItem.id);
                        setOpenItem(null);
                      }}
                      className="h-12 flex-1 rounded-md bg-(--brand) [background:var(--button-fill,var(--brand))] px-4 font-semibold text-(--button-ink,var(--on-brand)) transition-[filter] hover:brightness-105 active:translate-y-px"
                    >
                      {labels.add}
                    </button>
                  </div>
                )
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* Le panier */}
      <Dialog open={cartOpen && count > 0} onOpenChange={setCartOpen}>
        <DialogContent data-theme="light" style={vars} onOpenAutoFocus={focusWindow} className="sm:max-w-lg">
          {table && slug ? (
            <TableBasket
              table={table}
              items={byId}
              labels={labels}
              onSent={({ tabId: id, repeated }) => {
                setPicked(null);
                setCurrentOrder(slug, id);
                router.push(`/${slug}/commande/${id}${query}${repeated ? `${query ? "&" : "?"}deja=1` : ""}`);
              }}
              onFriend={(friend) => {
                setPicked(friend);
                setCartOpen(false);
              }}
              onAsk={() => setAskLater(false)}
            />
          ) : (
            <LocalBasket
              ordering={ordering}
              lines={lines}
              total={total}
              note={note}
              labels={labels}
              onNote={setNote}
              onAdd={context.add}
              onRemove={context.remove}
            />
          )}
        </DialogContent>
      </Dialog>
    </MenuContext.Provider>
  );
}

/** Ouvre la fiche d'un article. Le modèle met dedans ce qu'il veut : une ligne, une carte, une photo. */
export function ItemTrigger({
  item,
  className,
  children,
}: {
  item: TemplateItem;
  className?: string;
  children: React.ReactNode;
}) {
  const { open } = useMenu();
  return (
    <button
      type="button"
      onClick={() => open(item)}
      data-soldout={item.available ? undefined : ""}
      className={cn("text-left", className)}
    >
      {children}
    </button>
  );
}

/** Le petit bouton « + » qui met un article au panier sans ouvrir sa fiche. N'apparaît que s'il est commandable. */
export function QuickAdd({ item, className }: { item: TemplateItem; className?: string }) {
  const { canOrder, add, quantity, addLabel } = useMenu();
  if (!canOrder || !orderable(item)) return null;
  const count = quantity(item.id);
  return (
    <button
      type="button"
      onClick={() => add(item.id)}
      aria-label={`${addLabel} : ${item.name}`}
      className={cn(
        "relative grid size-9 shrink-0 place-items-center rounded-full bg-(--brand) [background:var(--button-fill,var(--brand))] text-(--button-ink,var(--on-brand)) transition-transform active:scale-90",
        className,
      )}
    >
      <Plus aria-hidden="true" strokeWidth={2.5} className="size-4" />
      {count > 0 && (
        <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-(--on-brand) text-[0.6875rem] font-bold text-(--brand) tabular-nums ring-2 ring-(--brand)">
          {count}
        </span>
      )}
    </button>
  );
}
