import type { Guest, Tab } from "@/lib/db/types";
import type { OrderProblem } from "@/lib/orders/rules";
import { applyChanges, guestOf, ME, nextRank, SHARED, type TabChange, type TabHint } from "@/lib/orders/tab";
import { newTableCode } from "@/lib/orders/table-code";
import { randomId } from "@/lib/utils/id";
import type { TableAnswer, TableRequest } from "./table-api";

/*
 * Le panier de la table, vu d'un téléphone (ARCHITECTURE.md §6.5).
 *
 * Chaque geste s'affiche aussitôt, puis part au serveur en arrière-plan. Tant
 * qu'il n'est pas enregistré, il reste sur le téléphone et repart tout seul :
 * une coupure d'Internet ne fait rien perdre, et ne bloque rien.
 *
 * Un téléphone regarde d'abord. Il ne compte comme une personne qu'à son premier
 * geste, ou si quelqu'un d'autre choisit pendant que sa page est ouverte.
 */

export type TablePhase =
  /** Pas encore assis : on le demande au serveur. On peut déjà choisir. */
  | "joining"
  /** « Êtes-vous avec eux ? » */
  | "asking"
  | "in"
  /** L'addition vient d'être payée. */
  | "paid";

export interface TableState {
  phase: TablePhase;
  /** L'addition, avec ce que ce téléphone vient de changer. Il y figure toujours, même avant de compter pour le serveur. */
  tab: Tab;
  /** La personne qui tient ce téléphone. */
  me: string;
  hints: TabHint[];
  /** Le serveur ne répond pas : les choix attendent sur le téléphone. */
  offline: boolean;
  /** L'écoute en direct est ouverte. */
  live: boolean;
  /** La table ne peut pas recevoir de commande : verrou, code changé… */
  problem: OrderProblem | null;
  /** L'heure du serveur, moins celle du téléphone. */
  skew: number;
  /** Ce qui vient de se passer sans que ce téléphone y soit pour rien : un autre a envoyé, ou une commande est revenue. */
  news: { kind: "sent"; by: string } | { kind: "returned" } | null;
}

export type SendOutcome = { ok: true; tabId: string; repeated: boolean } | { ok: false; problem: OrderProblem | "lost" | "ask"; itemId?: string };

export interface TableLink {
  call: (request: TableRequest) => Promise<TableAnswer>;
  /** Ouvre l'écoute en direct d'une addition, et rend de quoi l'arrêter. Absente : le panier se met à jour à chaque geste. */
  watch?: (tab: Pick<Tab, "id" | "establishmentId">, onChange: (tab: Tab | null, live: boolean) => void) => Promise<() => void>;
  /** La page est-elle à l'écran ? */
  visible?: () => boolean;
}

/** Les gestes rapprochés partent ensemble. */
const DEBOUNCE_MS = 450;
const RETRY_MS = 2_000;
const MAX_RETRY_MS = 30_000;
/** Se déclarer à table n'a rien d'urgent, et ne doit pas partir de tous les téléphones au même instant. */
const PRESENCE_MS = 600;

/** Avant d'avoir une clé du serveur, la personne en porte une provisoire. */
const LOCAL = "moi000";
const NOBODY: Tab = {
  id: "",
  establishmentId: "",
  tableId: "",
  label: "",
  status: "open",
  guests: {},
  draft: {},
  notes: {},
  orders: [],
  requests: [],
  total: 0,
  dishes: 0,
  sentBy: null,
  returned: null,
  strangers: false,
  rev: 0,
  createdAt: 0,
  touchedAt: 0,
  orderedAt: null,
  paidAt: null,
};
const self = (rank: number, device: string): Guest => ({ rank, name: "", device, friend: false, touchedAt: 0 });

/** L'état affiché par le serveur, avant que le téléphone prenne la main. */
export const IDLE_TABLE: TableState = {
  phase: "joining",
  tab: { ...NOBODY, guests: { [LOCAL]: self(1, "") } },
  me: LOCAL,
  hints: [],
  offline: false,
  live: false,
  problem: null,
  skew: 0,
  news: null,
};

export class TableStore {
  private state: TableState = IDLE_TABLE;
  /** L'addition telle que le serveur la connaît ; `null` tant qu'on n'est pas assis. */
  private base: Tab | null = null;
  /** L'empreinte de ce téléphone : c'est par elle qu'il se reconnaît dans l'addition. */
  private device = "";
  /** Les changements que le serveur n'a pas encore, du plus ancien au plus récent. */
  private pending = new Map<string, TabChange>();
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private presence: ReturnType<typeof setTimeout> | undefined;
  private retryMs = RETRY_MS;
  private joining: Promise<void> | null = null;
  private flushing: Promise<void> | null = null;
  private sending = false;
  private seq = 0;
  /** Le numéro de l'envoi en cours. Tant que le serveur n'a pas répondu, renvoyer, c'est renvoyer le même. */
  private attempt: string | null = null;
  private watched: string | null = null;
  private stopWatching: () => void = () => {};
  private running = false;

  constructor(private link: TableLink) {}

  /* ——— Pour useSyncExternalStore ——— */

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  get = (): TableState => this.state;

  private set(patch: Partial<TableState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener());
  }

  /** La clé de ce téléphone dans l'addition ; `null` tant qu'il n'y compte pas. */
  private key(): string | null {
    return this.base && this.device ? guestOf(this.base, this.device) : null;
  }

  /** Redessine l'addition : ce que dit le serveur, plus ce que ce téléphone vient de changer. */
  private redraw(patch: Partial<TableState> = {}): void {
    const base = this.base ?? NOBODY;
    const me = this.key() ?? LOCAL;
    const seated = base.guests[me] ? base : { ...base, guests: { ...base.guests, [me]: self(nextRank(base), this.device) } };
    const changes = [...this.pending.values()];
    const tab = changes.length > 0 ? { ...seated, ...applyChanges(seated, me, changes, seated.guests[me].touchedAt) } : seated;
    this.set({ tab, me, ...patch });
  }

  /* ——— La vie de la page ——— */

  start(): void {
    if (this.running) return;
    this.running = true;
    void this.join();
  }

  stop(): void {
    this.running = false;
    clearTimeout(this.timer);
    clearTimeout(this.presence);
    this.presence = undefined;
    this.unwatch();
  }

  /** La page revient à l'écran, ou Internet revient : on rattrape le retard sans attendre. */
  wake(): void {
    if (!this.running) return;
    this.retryMs = RETRY_MS;
    if (this.state.phase === "joining") void this.join();
    else if (this.state.phase === "in") {
      if (this.base) this.follow(this.base);
      if (this.pending.size > 0) void this.flush();
      else if (!this.state.live) void this.look();
      this.declare();
    }
  }

  /* ——— S'asseoir ——— */

  /** `choice` : la réponse à « Êtes-vous avec eux ? ». */
  join(choice?: string): Promise<void> {
    this.joining ??= this.sit(choice).finally(() => {
      this.joining = null;
    });
    return this.joining;
  }

  private async sit(choice?: string): Promise<void> {
    try {
      const answer = await this.link.call({ op: "join", ...(choice ? { with: choice } : {}) });
      this.heard(answer);
      if (!answer.ok) this.set({ problem: answer.problem });
      else if (answer.kind === "ask") this.set({ phase: "asking", hints: answer.hints, problem: null });
      else this.enter(answer.tab, answer.device);
    } catch {
      this.lost(() => this.join(choice));
    }
  }

  private enter(tab: Tab, device: string): void {
    this.device = device;
    this.base = tab;
    this.catchUp();
    this.redraw({ phase: "in", hints: [], problem: null });
    this.follow(tab);
    if (this.pending.size > 0) void this.flush();
    else this.declare();
  }

  /** Quelqu'un d'autre choisit, et cette page est à l'écran : cette personne compte, même si elle n'a encore rien pris. */
  private declare(): void {
    const others = this.base && this.base.orderedAt === null && Object.keys(this.base.guests).length > 0;
    if (!others || this.key() || this.presence || this.state.phase !== "in" || this.link.visible?.() === false) return;
    this.presence = setTimeout(
      () => {
        this.presence = undefined;
        if (this.running && !this.key() && this.link.visible?.() !== false) void this.flush(true);
      },
      PRESENCE_MS * (1 + Math.random() * 2),
    );
  }

  /** La nouvelle est lue. */
  clearNews(): void {
    if (this.state.news) this.set({ news: null });
  }

  /** On n'est plus de cette addition : on repart de zéro, en gardant ce qui n'était pas encore enregistré. */
  private restart(): void {
    // Les amis sans téléphone étaient dans l'ancienne addition ; ses propres choix, eux, suivent la personne.
    for (const [key, change] of this.pending) if (change.kind !== "note" && change.who !== ME) this.pending.delete(key);
    this.unwatch();
    this.base = null;
    this.redraw({ phase: "joining", live: false });
    void this.join();
  }

  /** « Pas avec eux ? » */
  async leave(): Promise<boolean> {
    if (this.state.phase !== "in" || !this.base) return false;
    try {
      await this.flush();
      // Pas encore compté comme une personne ici : il suffit de s'asseoir ailleurs.
      const answer = await this.link.call(this.key() ? { op: "leave", tabId: this.base.id } : { op: "join", with: "new" });
      this.heard(answer);
      if (!answer.ok || answer.kind !== "in") return false;
      this.enter(answer.tab, answer.device);
      return true;
    } catch {
      this.set({ offline: true });
      return false;
    }
  }

  /* ——— Choisir ——— */

  private change(change: TabChange): void {
    // L'addition est payée : le geste suivant ouvre un panier neuf.
    if (this.state.phase === "paid") this.restart();
    this.pending.set(keyOf(change), change);
    this.redraw();
    this.later(DEBOUNCE_MS);
  }

  /** Dans un message, la personne qui tient ce téléphone s'appelle toujours « moi ». */
  private alias(who: string): string {
    return who === this.state.me ? ME : who;
  }

  setLine(who: string, itemId: string, quantity: number): void {
    const target = this.state.phase === "paid" && who !== SHARED ? ME : this.alias(who);
    this.change({ kind: "line", who: target, itemId, quantity });
  }
  setNote(text: string): void {
    this.change({ kind: "note", text });
  }
  setName(who: string, name: string): void {
    this.change({ kind: "name", who: this.alias(who), name });
  }
  /** Un ami sans téléphone. Sa clé est choisie ici : on peut choisir pour lui sans attendre. */
  addFriend(name: string): string {
    const who = newTableCode();
    this.change({ kind: "friend", who, name });
    return who;
  }

  private later(ms: number): void {
    if (!this.running) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), ms);
  }

  /** Enregistre les derniers gestes. `force` : même sans geste, pour se déclarer à table. */
  flush(force = false): Promise<void> {
    if (this.flushing) return this.flushing;
    if (this.sending || (this.pending.size === 0 && !force) || this.state.phase !== "in" || !this.base) return Promise.resolve();
    clearTimeout(this.timer);
    this.flushing = this.save(this.base.id).finally(() => {
      this.flushing = null;
      // Des gestes sont arrivés pendant l'enregistrement.
      if (this.pending.size > 0 && !this.state.offline && this.state.phase === "in" && !this.state.problem) this.later(DEBOUNCE_MS);
    });
    return this.flushing;
  }

  private async save(tabId: string): Promise<void> {
    const sent = [...this.pending];
    try {
      const answer = await this.link.call({ op: "save", tabId, seq: this.nextSeq(), changes: sent.map(([, change]) => change) });
      this.heard(answer);
      if (answer.ok) {
        this.forget(sent);
        if (answer.kind === "in") this.accept(answer.tab);
      } else if (answer.problem === "gone") this.restart();
      // Trop de gestes à la fois : ils attendent leur tour.
      else if (answer.problem === "too-many") this.lost(() => this.flush(), false);
      else this.set({ problem: answer.problem });
    } catch {
      this.lost(() => this.flush());
    }
  }

  /** Ces changements sont enregistrés. S'ils ont encore bougé depuis, on garde le plus récent. */
  private forget(sent: [string, TabChange][]): void {
    for (const [key, change] of sent) if (this.pending.get(key) === change) this.pending.delete(key);
  }

  /** Relit l'addition : quand la page s'ouvre sur le panier, sans écoute en direct. */
  async look(): Promise<void> {
    if (this.state.phase !== "in" || !this.base) return;
    try {
      const answer = await this.link.call({ op: "look", tabId: this.base.id });
      this.heard(answer);
      if (answer.ok && answer.kind === "in") this.accept(answer.tab);
      else if (!answer.ok && answer.problem === "gone") this.restart();
    } catch {
      this.set({ offline: true });
    }
  }

  /* ——— Envoyer ——— */

  async send(): Promise<SendOutcome> {
    if (this.sending) return { ok: false, problem: "lost" };
    if (this.state.phase === "asking") return { ok: false, problem: "ask" };
    if (this.state.phase === "joining") await this.join();
    // Un enregistrement en route finit d'abord : arrivé après l'envoi, il remettrait les plats dans le panier.
    await this.flushing;
    if (this.state.phase !== "in" || !this.base) {
      const phase = this.state.phase as TablePhase;
      return { ok: false, problem: phase === "asking" ? "ask" : (this.state.problem ?? "lost") };
    }
    this.sending = true;
    clearTimeout(this.timer);
    this.attempt ??= randomId();
    const sent = [...this.pending];
    try {
      const answer = await this.link.call({ op: "send", tabId: this.base.id, seq: this.nextSeq(), requestId: this.attempt, changes: sent.map(([, change]) => change) });
      // Le serveur a répondu, oui ou non : cet envoi est terminé.
      this.attempt = null;
      this.heard(answer);
      if (answer.ok && answer.kind === "sent") {
        this.forget(sent);
        this.accept(answer.tab);
        return { ok: true, tabId: answer.tab.id, repeated: answer.repeated };
      }
      if (!answer.ok) {
        if (answer.problem === "gone") this.restart();
        else if (answer.problem === "already") void this.look();
        return { ok: false, problem: answer.problem, ...(answer.itemId ? { itemId: answer.itemId } : {}) };
      }
      return { ok: false, problem: "lost" };
    } catch {
      // La réponse s'est perdue : la commande est peut-être arrivée. On garde le numéro pour le prochain essai.
      this.set({ offline: true });
      return { ok: false, problem: "lost" };
    } finally {
      this.sending = false;
      if (this.pending.size > 0) this.later(DEBOUNCE_MS);
    }
  }

  /* ——— Ce que dit le serveur ——— */

  private nextSeq(): number {
    this.seq = Math.max(this.seq + 1, Date.now() + this.state.skew);
    return this.seq;
  }

  /** Nos numéros suivent ceux que le serveur a vus : la page a pu se recharger, ou être ouverte deux fois. */
  private catchUp(): void {
    const me = this.key();
    this.seq = Math.max(this.seq, (me && this.base?.guests[me]?.seq) || 0);
  }

  /** Le serveur a répondu : Internet est là, et on sait quelle heure il est chez lui. */
  private heard(answer: TableAnswer): void {
    this.retryMs = RETRY_MS;
    this.set({ offline: false, skew: answer.now - Date.now() });
  }

  /** Le serveur n'a pas répondu. On réessaie, de moins en moins souvent. */
  private lost(retry: () => Promise<void>, offline = true): void {
    this.set({ offline });
    if (!this.running) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void retry(), this.retryMs);
    this.retryMs = Math.min(this.retryMs * 2, MAX_RETRY_MS);
  }

  /** Une version de l'addition. Plus ancienne que celle qu'on a, elle ne compte pas. */
  private accept(tab: Tab): void {
    if (!this.base || tab.id !== this.base.id || tab.rev < this.base.rev) return;
    const before = this.base;
    this.base = tab;
    this.catchUp();
    if (tab.status === "paid") {
      this.pending.clear();
      this.unwatch();
      this.redraw({ phase: "paid", live: false });
      return;
    }
    // La commande est partie sans nous, ou le serveur a ouvert la table : il faut dire si on est avec eux.
    if (tab.orderedAt !== null && this.key() === null) {
      this.restart();
      return;
    }
    if (tab.returned && !before.returned) this.set({ news: { kind: "returned" } });
    else if (tab.sentBy && tab.sentBy !== this.key() && tab.requests.at(-1) !== before.requests.at(-1)) this.set({ news: { kind: "sent", by: tab.sentBy } });
    this.redraw();
    this.declare();
  }

  private follow(tab: Tab): void {
    if (!this.link.watch || this.watched === tab.id || !this.running) return;
    this.unwatch();
    this.watched = tab.id;
    this.link
      .watch(tab, (next, live) => {
        if (this.watched !== tab.id) return;
        if (live !== this.state.live) this.set({ live });
        if (next) this.accept(next);
      })
      .then(
        (stop) => {
          if (this.watched === tab.id) this.stopWatching = stop;
          else stop();
        },
        () => {
          // Le module d'écoute n'a pas pu se charger : le panier vit sans lui.
          if (this.watched === tab.id) this.watched = null;
        },
      );
  }

  private unwatch(): void {
    this.watched = null;
    this.stopWatching();
    this.stopWatching = () => {};
  }
}

/** Deux changements de même clé parlent de la même chose : seul le dernier compte. */
function keyOf(change: TabChange): string {
  if (change.kind === "line") return `line/${change.who}/${change.itemId}`;
  return change.kind === "note" ? "note" : `${change.kind}/${change.who}`;
}
