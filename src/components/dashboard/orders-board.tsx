"use client";

import { useEffect, useState, useTransition } from "react";
import { Plus, Volume2, VolumeX, WifiOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { addPushDevice, advanceOrder, keepTable, payTable, removePushDevice, reopenTable } from "@/app/app/[estId]/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Order, OrderStatus, Tab } from "@/lib/db/types";
import { isOpen, STATUS_LABELS } from "@/lib/orders/rules";
import { canMove, handlesTables, type Station } from "@/lib/orders/stations";
import { groupLines, isAlive } from "@/lib/orders/tab";
import { cn } from "@/lib/utils/cn";
import { formatPrice } from "@/lib/utils/format";
import { KitchenView } from "./orders/kitchen-view";
import { PauseControl, type Service } from "./orders/pause-control";
import { PushCard } from "./orders/push-card";
import { ServeList } from "./orders/serve-list";
import { AddDialog, TableDialog, type StaffMenu, type Target } from "./orders/staff-menu";
import { clock, LoneOrder, plural, summary, TabCard, TONE, type BoardActions } from "./orders/tab-card";
import { useOrders } from "./orders/use-orders";
import { useRinger } from "./orders/use-ringer";

/*
 * L'écran de commandes (ARCHITECTURE.md §6.6) : une carte par addition. Les
 * commandes arrivent en direct, et sonnent jusqu'à ce qu'on réponde. Chaque
 * poste a le sien : la cuisine voit des bons sans prix, le serveur ce qu'il
 * doit servir et encaisser, le propriétaire et le gérant tout.
 */

interface OrdersBoardProps {
  establishmentId: string;
  /** Le poste de celui qui regarde : ce qu'il voit et les boutons qu'il peut toucher. */
  station: Station;
  /** Ce qui est déjà là au chargement de la page. */
  initial: { orders: Order[]; tabs: Tab[] };
  /** L'écoute commence à cet instant : on ne suit que le service en cours. */
  since: number;
  /** La carte et la salle, pour les commandes prises de vive voix. */
  menu: StaffMenu;
  /** La clé qui permet à ce téléphone de recevoir les notifications. `null` : elles ne sont pas réglées sur le serveur. */
  pushKey: string | null;
  /** La pause en cours, et la fermeture prévue par les horaires. */
  service: Service;
}

const LOST = "Le serveur n'a pas répondu : Internet a peut-être coupé. Réessayez.";

export function OrdersBoard({ establishmentId, station, initial, since: start, menu, pushKey, service }: OrdersBoardProps) {
  const { orders, setOrders, tabs, setTabs, paidIds, link, lostAt } = useOrders(establishmentId, initial, start);
  const [now, setNow] = useState(start);
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const [paying, setPaying] = useState<Tab | null>(null);
  const [paid, setPaid] = useState<Tab | null>(null);
  const [picking, setPicking] = useState(false);
  const [target, setTarget] = useState<Target | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startAction] = useTransition();

  // L'heure avance toute seule, pour les « Il y a 4 min ».
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 30_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);

  // « Rouvrir » reste une minute : le temps de voir qu'on s'est trompé de table.
  useEffect(() => {
    if (!paid) return;
    const timer = window.setTimeout(() => setPaid(null), 60_000);
    return () => window.clearTimeout(timer);
  }, [paid]);

  const ofTab = (tab: Tab) => orders.filter((order) => order.tabId === tab.id).sort((a, b) => a.createdAt - b.createdAt);
  const known = new Set(tabs.map((tab) => tab.id));
  const waiting = orders.filter((order) => order.status === "new").sort((a, b) => a.createdAt - b.createdAt);
  const toServe = orders.filter((order) => order.status === "ready").sort((a, b) => a.updatedAt - b.updatedAt);
  // La salle n'accepte pas : elle entend une note à chaque plat prêt. La cuisine, elle, à chaque commande prise par le serveur.
  const floor = station === "floor";
  const { ready, muted, unlock, setMuted } = useRinger({
    waiting: floor ? 0 : waiting.length,
    chime: floor ? toServe.length : station === "kitchen" ? orders.filter((order) => order.by === "staff" && order.status === "accepted").length : 0,
    count: floor ? toServe.length : waiting.length,
    alarm: link === "lost",
    heading: (floor ? toServe[0]?.tableLabel : waiting[0]?.tableLabel) ?? "Commandes",
  });
  const tables = handlesTables(station);

  // À faire : une addition (ou une commande seule) qui attend quelque chose. Un client qui relance passe devant ; sinon, la plus ancienne d'abord.
  const todo = [
    ...tabs.map((tab) => ({ key: tab.id, tab, orders: ofTab(tab) })),
    ...orders.filter((order) => !order.tabId || !known.has(order.tabId)).map((order) => ({ key: order.id, tab: null, orders: [order] })),
  ]
    .map((card) => ({ ...card, open: card.orders.filter((order) => isOpen(order.status)) }))
    .filter((card) => card.open.length > 0)
    .sort((a, b) => {
      const pressing = (card: typeof a) => (card.open.some((order) => order.status === "new" && order.nudgedAt) ? 0 : 1);
      return pressing(a) - pressing(b) || a.open[0].createdAt - b.open[0].createdAt;
    });
  const busy = new Set(todo.map((card) => card.key));
  // À table : tout est servi, il reste à payer. À encaisser : plus un geste depuis 4 heures.
  const due = tabs.filter((tab) => tab.total > 0 && !busy.has(tab.id)).sort((a, b) => a.touchedAt - b.touchedAt);
  const seated = due.filter((tab) => isAlive(tab, now));
  const left = due.filter((tab) => !isAlive(tab, now));
  const closed = orders.filter((order) => !isOpen(order.status) && !(order.tabId && known.has(order.tabId)));
  const open = tabs.filter((tab) => tab.total > 0);

  const run = (call: () => Promise<{ ok: boolean; message?: string }>, done: () => void) =>
    startAction(async () => {
      const result = await call().catch(() => null);
      if (!result) return setError(LOST);
      setError(result.ok ? null : (result.message ?? "Cela n'a pas fonctionné."));
      if (result.ok) done();
    });

  const advance = (order: Order, status: OrderStatus, reason = "") =>
    run(
      () => advanceOrder(establishmentId, order.id, status, reason),
      // Sans le direct, on applique le changement à la main.
      () => setOrders((current) => current.map((entry) => (entry.id === order.id ? { ...entry, status } : entry))),
    );

  const pay = (tab: Tab) => {
    setPaying(null);
    run(
      () => payTable(establishmentId, tab.id),
      () => {
        setTabs((current) => current.filter((entry) => entry.id !== tab.id));
        setPaid(tab);
      },
    );
  };

  const actions: BoardActions = {
    pending,
    advance: (order, status) => advance(order, status),
    reject: setRejecting,
    // Une commande pas encore servie : on demande, pour ne pas fermer la mauvaise table.
    pay: (tab) => (busy.has(tab.id) ? setPaying(tab) : pay(tab)),
    keep: (tab) =>
      run(
        () => keepTable(establishmentId, tab.id),
        () => setTabs((current) => current.map((entry) => (entry.id === tab.id ? { ...entry, strangers: false } : entry))),
      ),
    addTo: (tab) => setTarget({ tableId: tab.tableId, tabId: tab.id, label: tab.label }),
    may: (to) => canMove(station, to),
  };
  // Sur les additions, le serveur suit où en est chaque commande sans y toucher : « Servie » est dans « À servir ».
  const onTabs: BoardActions = floor ? { ...actions, may: () => false } : actions;

  return (
    <div>
      {link === "lost" && (
        <p role="alert" className="mb-6 flex items-center gap-4 rounded-lg bg-danger p-5 text-on-danger">
          <WifiOff aria-hidden="true" className="size-8 shrink-0" />
          <span>
            <strong className="block font-display text-xl leading-tight">Plus de connexion{lostAt ? ` depuis ${clock(lostAt)}` : ""}</strong>
            Les commandes n&apos;arrivent plus sur cet écran. Vérifiez Internet : il se rebranche tout seul.
          </span>
        </p>
      )}

      {/* Tant que le navigateur n'a pas reçu un premier geste, il refuse de faire du bruit. */}
      {!ready && !muted && (
        <button
          type="button"
          onClick={() => void unlock()}
          className="mb-6 flex w-full items-center gap-4 rounded-lg bg-accent p-4 text-left text-on-accent sm:p-5"
        >
          <Volume2 aria-hidden="true" className="size-7 shrink-0 sm:size-8" />
          <span>
            <strong className="block font-display text-lg leading-tight sm:text-xl">Touchez ici pour que ça sonne</strong>
            Sans ce geste, votre navigateur garde le silence quand {floor ? "un plat est prêt" : "une commande arrive"}.
          </span>
        </button>
      )}

      {pushKey && <PushCard
          scope={establishmentId}
          publicKey={pushKey}
          add={addPushDevice.bind(null, establishmentId)}
          remove={removePushDevice.bind(null, establishmentId)}
        />}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Badge tone={link === "on" ? "signal" : link === "lost" ? "danger" : "neutral"} dot={link === "on" ? "live" : true}>
          {link === "on" ? "En direct" : link === "lost" ? "Hors connexion" : "Connexion…"}
        </Badge>
        <span className="flex flex-wrap gap-2">
          <PauseControl establishmentId={establishmentId} service={service} />
          <Button variant="outline" onClick={() => setMuted(!muted)}>
          {muted ? <VolumeX aria-hidden="true" className="size-4" /> : <Volume2 aria-hidden="true" className="size-4" />}
          {muted ? "Remettre la sonnerie" : "Couper la sonnerie"}
          </Button>
        </span>
      </div>
      <PauseControl establishmentId={establishmentId} service={service} banner />

      {error && (
        <p role="alert" className="mb-4 rounded-md bg-danger-soft px-4 py-3 text-sm font-medium text-danger-text">
          {error}
        </p>
      )}

      {station === "kitchen" ? (
        <KitchenView orders={orders} now={now} actions={actions} />
      ) : (
        <>
      {/* Toute la salle d'un coup d'œil : combien de tables, et combien à encaisser. */}
      <div className="mb-6 flex items-center justify-between gap-4 rounded-lg border border-line bg-surface-raised px-5 py-4">
        <p className="min-w-0">
          <span className="block font-display text-2xl leading-tight font-bold tabular-nums">{formatPrice(open.reduce((sum, tab) => sum + tab.total, 0))}</span>
          <span className="text-sm text-fg-muted">{open.length === 0 ? "Aucune table ouverte" : `${plural(open.length, "table")} ouverte${open.length > 1 ? "s" : ""}, à encaisser`}</span>
        </p>
        <Button variant="secondary" onClick={() => setPicking(true)} aria-label="Prendre une commande à une table">
          <Plus aria-hidden="true" className="size-4" />
          Table
        </Button>
      </div>

      {paid && (
        <p role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-success-soft px-4 py-2.5 text-sm font-medium text-success-text">
          <span>
            {paid.label} : {formatPrice(paid.total)}, payée. La table est libre.
          </span>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() =>
              run(
                () => reopenTable(establishmentId, paid.id),
                () => {
                  setTabs((current) => (current.some((entry) => entry.id === paid.id) ? current : [...current, paid]));
                  setPaid(null);
                },
              )
            }
          >
            Rouvrir
          </Button>
        </p>
      )}

      {floor && <ServeList orders={toServe} tabs={tabs} actions={actions} />}
      {floor && todo.length > 0 && <h2 className="mb-4 font-display text-lg font-bold">En cours ({todo.length})</h2>}

      {todo.length === 0 && (
        <div className="rounded-lg border border-dashed border-line-strong p-10 text-center">
          <p className="font-display text-xl font-bold">{floor ? "Aucune commande en cours." : "Rien à préparer."}</p>
          <p className="mt-2 text-fg-muted">Une commande apparaît ici dès qu&apos;une table envoie son panier.</p>
        </div>
      )}

      <ul className="grid items-start gap-4 sm:grid-cols-2">
        <AnimatePresence initial={false}>
          {todo.map((card) => (
            <motion.li
              key={card.key}
              layout
              initial={{ opacity: 0, scale: 0.92, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className={cn(
                "flex flex-col rounded-lg border bg-surface-raised p-5 shadow-sm",
                card.open.some((order) => order.status === "new") ? "border-accent" : "border-line",
              )}
            >
              {card.tab ? (
                <TabCard tab={card.tab} orders={card.orders} now={now} actions={onTabs} />
              ) : (
                <LoneOrder order={card.orders[0]} paid={paidIds.includes(card.orders[0].tabId ?? "")} now={now} actions={onTabs} />
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {seated.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 font-display text-lg font-bold">À table ({seated.length})</h2>
          <ul className="grid items-start gap-3 sm:grid-cols-2">
            {seated.map((tab) => (
              <li key={tab.id} className="rounded-lg border border-line bg-surface-raised p-4">
                <TabCard tab={tab} orders={ofTab(tab)} now={now} compact actions={onTabs} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {left.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-bold">À encaisser ({left.length})</h2>
          <p className="mt-1 mb-4 text-sm text-fg-muted">
            Plus un geste depuis 4 heures. Ces tables sont libres pour les clients suivants, mais « Payée » n&apos;a pas été touchée.
          </p>
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface-raised">
            {left.map((tab) => (
              <li key={tab.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{tab.label}</span>
                  <span className="text-fg-muted">
                    {summary(tab)}, {clock(tab.orderedAt ?? tab.touchedAt)}
                  </span>
                </span>
                <span className="ml-auto flex items-center gap-3">
                  <span className="font-semibold tabular-nums">{formatPrice(tab.total)}</span>
                  <Button variant="secondary" disabled={pending} onClick={() => actions.pay(tab)}>
                    Payée
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {closed.length > 0 && (
        <details className="mt-10">
          <summary className="cursor-pointer font-display text-lg font-bold">Terminées ({closed.length})</summary>
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface-raised">
            {closed.map((order) => (
              <li key={order.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {order.tableLabel}, {clock(order.createdAt)}
                  </span>
                  <span className="text-fg-muted">
                    {groupLines(order.lines)
                      .map((line) => `${line.quantity} × ${line.name}`)
                      .join(", ")}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="tabular-nums">{formatPrice(order.total)}</span>
                  <Badge tone={TONE[order.status]}>
                    {order.status === "cancelled" && order.cancelledBy === "guest" ? "Annulée par le client" : STATUS_LABELS[order.status]}
                  </Badge>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
        </>
      )}

      {tables && picking && (
        <TableDialog
          menu={menu}
          tabs={tabs}
          now={now}
          onClose={() => setPicking(false)}
          onPick={(next) => {
            setPicking(false);
            setTarget(next);
          }}
        />
      )}
      {tables && target && (
        <AddDialog
          establishmentId={establishmentId}
          menu={menu}
          target={target}
          onClose={() => setTarget(null)}
          onAdded={(order, tab) => {
            setTarget(null);
            // Sans le direct, on l'affiche à la main.
            setOrders((current) => (current.some((entry) => entry.id === order.id) ? current : [order, ...current]));
            setTabs((current) => {
              const others = current.filter((entry) => entry.id !== tab.id);
              const shown = current.find((entry) => entry.id === tab.id);
              return [...others, shown && shown.rev > tab.rev ? shown : tab];
            });
          }}
        />
      )}

      {paying && (
        <Dialog open onOpenChange={(isOpening) => !isOpening && setPaying(null)}>
          <DialogContent>
            <DialogTitle>{paying.label} a payé ?</DialogTitle>
            <DialogDescription>
              Une commande de cette table n&apos;est pas encore servie. Elle restera affichée jusqu&apos;à « Servie », et la table sera libre pour les clients
              suivants.
            </DialogDescription>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPaying(null)}>
                Pas encore
              </Button>
              <Button onClick={() => pay(paying)}>Oui, {formatPrice(paying.total)} payés</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {rejecting && (
        <Dialog open onOpenChange={(isOpening) => !isOpening && setRejecting(null)}>
          <DialogContent>
            <DialogTitle>Refuser cette commande ?</DialogTitle>
            <DialogDescription>
              {rejecting.tableLabel}. Le client verra le motif, et ses plats reviendront dans son panier : il pourra corriger et renvoyer.
            </DialogDescription>
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                const reason = String(new FormData(event.currentTarget).get("reason") ?? "");
                advance(rejecting, "rejected", reason);
                setRejecting(null);
              }}
            >
              <Input name="reason" placeholder="Le motif : « Il n'y a plus de poisson »" maxLength={120} autoFocus />
              <DialogFooter>
                <Button type="submit" variant="danger">
                  Refuser la commande
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
