import { after } from "next/server";
import { z } from "zod";
import { isLockedError } from "@/lib/db/core";
import { getMenu } from "@/lib/db/menu";
import { joinTab, leaveTab, lookTab, saveTab, sendTab, type Seat } from "@/lib/db/tabs";
import { MAX_QUANTITY, type OrderProblem } from "@/lib/orders/rules";
import { GUEST_KEY, ME, SHARED, type TabChange } from "@/lib/orders/tab";
import { findTable } from "@/lib/orders/table-code";
import { loadPublicPage } from "@/lib/public/load";
import type { TableAnswer } from "@/lib/public/table-api";
import { publicView } from "@/lib/public/view";
import { notifyStaff } from "@/lib/push/notify";
import { getCatalog } from "@/lib/settings/load";
import { allow, clientKey, deviceKey, deviceTag } from "@/lib/utils/rate-limit";

/*
 * Le panier de la table (ARCHITECTURE.md §6.5) : s'asseoir, choisir, envoyer.
 * Le navigateur n'envoie que des identifiants et des quantités ; les prix sont
 * relus ici, et le code de la table est exigé à chaque appel.
 */

const MINUTE = 60_000;
/** Un panier, même énorme, tient largement dedans. */
const MAX_BODY = 64_000;

const who = z.union([z.literal(SHARED), z.literal(ME), z.string().regex(GUEST_KEY)]);
const change = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("line"), who, itemId: z.string().min(1).max(64), quantity: z.number().int().min(0).max(MAX_QUANTITY) }),
  z.object({ kind: z.literal("note"), text: z.string().max(400) }),
  z.object({ kind: z.literal("name"), who, name: z.string().max(80) }),
  z.object({ kind: z.literal("friend"), who, name: z.string().max(80) }),
]);
const tabId = z.uuid();
const changes = z.array(change).max(400);
const seq = z.number().int().min(1);
const place = { slug: z.string().max(80), ref: z.string().max(20) };
const schema = z.discriminatedUnion("op", [
  z.object({ ...place, op: z.literal("join"), with: z.union([z.literal("new"), tabId]).optional() }),
  z.object({ ...place, op: z.literal("look"), tabId }),
  z.object({ ...place, op: z.literal("save"), tabId, seq, changes }),
  z.object({ ...place, op: z.literal("leave"), tabId }),
  z.object({ ...place, op: z.literal("send"), tabId, seq, requestId: z.uuid(), changes }),
]);

/** Une réponse, sans l'heure : elle est ajoutée au moment de partir. */
type Answer = TableAnswer extends infer A ? (A extends unknown ? Omit<A, "now"> : never) : never;
const refuse = (problem: OrderProblem, itemId?: string): Answer => ({ ok: false, problem, ...(itemId ? { itemId } : {}) });

async function read(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function answer(request: Request): Promise<Answer> {
  const parsed = schema.safeParse(await read(request));
  if (!parsed.success) return refuse("unreadable");
  const asked = parsed.data;

  const page = await loadPublicPage(asked.slug);
  const view = page ? publicView(page.establishment, true, await getCatalog()) : null;
  if (!page || view?.ordering !== "table") return refuse("closed");
  // Le code de la table est dans son QR Code : sans lui, on ne s'assoit pas.
  const table = findTable(page.tables, asked.ref);
  if (!table) return refuse("no-table");

  const key = await deviceKey();
  const connection = await clientKey();
  // Par téléphone, et très largement par connexion : tout un restaurant partage le même Wi-Fi.
  if (!allow(`table:${key}`, 150, MINUTE) || !allow(`table:${connection}`, 1500, MINUTE)) return refuse("too-many");

  const seat: Seat = { establishmentId: page.establishment.id, tableId: table.id, tableLabel: table.label };
  const device = deviceTag(key);
  const onTheMenu = new Set(page.items.map((item) => item.id));
  const known = (list: TabChange[]) => list.filter((one) => one.kind !== "line" || one.quantity === 0 || onTheMenu.has(one.itemId));

  if (asked.op === "join") {
    const joined = await joinTab(seat, device, asked.with);
    if (joined.kind === "none") return refuse("no-table");
    return joined.kind === "ask" ? { ok: true, kind: "ask", hints: joined.hints } : { ok: true, kind: "in", tab: joined.tab, device };
  }

  if (asked.op !== "send") {
    const result =
      asked.op === "look"
        ? await lookTab(seat, asked.tabId, device)
        : asked.op === "save"
          ? await saveTab(seat, asked.tabId, device, asked.seq, known(asked.changes))
          : await leaveTab(seat, asked.tabId, device);
    return result ? { ok: true, kind: "in", tab: result, device } : refuse("gone");
  }

  // Fermé, ou en pause : le panier est gardé, rien ne part.
  if (view.closed) return refuse("resting");

  // Un envoi sonne dans un restaurant : le frein est plus serré.
  const brakes: [string, number][] = [
    [`order:${key}`, 6],
    [`order:${seat.establishmentId}:${seat.tableId}`, 12],
    [`order:${connection}`, 90],
  ];
  if (!brakes.every(([name, limit]) => allow(name, limit, MINUTE))) return refuse("too-many");

  // La carte est relue dans la base, et non dans le cache : une rupture décidée à l'instant compte.
  const menu = await getMenu(seat.establishmentId);
  const visible = new Set(menu.categories.filter((category) => category.visible).map((category) => category.id));
  const items = menu.items.filter((item) => visible.has(item.categoryId));
  const sent = await sendTab(seat, asked.tabId, device, asked.seq, asked.requestId, known(asked.changes), items);
  if (!sent.ok) return refuse(sent.problem, sent.itemId);
  // Les téléphones du personnel sonnent après la réponse : le client n'attend pas.
  if (!sent.repeated) after(() => notifyStaff(sent.order, sent.joined ? "added" : "new"));
  return { ok: true, kind: "sent", tab: sent.tab, device, repeated: sent.repeated };
}

export async function POST(request: Request): Promise<Response> {
  // Seules les pages du site appellent cette adresse.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response(null, { status: 403 });
  let result: Answer;
  try {
    result = await answer(request);
  } catch (error) {
    // L'alarme a verrouillé la base (REPONSES.md, section J) : la carte reste lisible, mais rien ne s'enregistre.
    if (!isLockedError(error)) throw error;
    result = refuse("locked");
  }
  return Response.json({ ...result, now: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
