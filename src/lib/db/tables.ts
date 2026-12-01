import "server-only";

import { newTableCode } from "@/lib/orders/table-code";
import { assertWritable, db, many } from "./core";
import type { Table, Zone } from "./types";

const establishment = (id: string) => db().collection("establishments").doc(id);
const zones = (establishmentId: string) => establishment(establishmentId).collection("zones");
const tables = (establishmentId: string) => establishment(establishmentId).collection("tables");

export interface Floor {
  zones: Zone[];
  tables: Table[];
}

export async function getFloor(establishmentId: string): Promise<Floor> {
  const [zoneSnapshot, tableSnapshot] = await Promise.all([
    zones(establishmentId).orderBy("position", "asc").get(),
    tables(establishmentId).orderBy("number", "asc").get(),
  ]);
  return {
    zones: many<Omit<Zone, "id">>(zoneSnapshot),
    tables: many<Omit<Table, "id">>(tableSnapshot),
  };
}

/** La table qui porte ce numéro, ou `null`. */
export async function getTableByNumber(establishmentId: string, number: number): Promise<Table | null> {
  const snapshot = await tables(establishmentId).where("number", "==", number).limit(1).get();
  return many<Omit<Table, "id">>(snapshot)[0] ?? null;
}

/**
 * Crée une zone et ses tables d'un coup. Les numéros continuent après le plus
 * grand déjà attribué : chaque table de l'établissement a un numéro unique,
 * donc une adresse unique.
 */
export async function createZone(
  establishmentId: string,
  name: string,
  count: number,
  unit: string,
): Promise<void> {
  await assertWritable();
  const existing = await tables(establishmentId).orderBy("number", "desc").limit(1).get();
  const start = existing.empty ? 0 : (existing.docs[0].data() as Table).number;
  const zoneRef = zones(establishmentId).doc();
  const batch = db().batch();
  batch.set(zoneRef, { name, position: Date.now() });
  for (let index = 1; index <= count; index += 1) {
    const number = start + index;
    batch.set(tables(establishmentId).doc(), { zoneId: zoneRef.id, number, label: `${name} — ${unit} ${number}`, code: newTableCode() });
  }
  await batch.commit();
}

/** Donne un code aux tables qui n'en ont pas encore : celles créées avant le 29 novembre 2026. Rend leur nombre. */
export async function protectTables(establishmentId: string): Promise<number> {
  await assertWritable();
  const bare = (await tables(establishmentId).get()).docs.filter((doc) => !(doc.data() as Table).code);
  const batch = db().batch();
  bare.forEach((doc) => batch.update(doc.ref, { code: newTableCode() }));
  await batch.commit();
  return bare.length;
}

/** Change le code d'une table : son ancien QR Code cesse de marcher. Faux si la table n'existe pas. */
export async function renewTableCode(establishmentId: string, tableId: string): Promise<boolean> {
  await assertWritable();
  const ref = tables(establishmentId).doc(tableId);
  if (!(await ref.get()).exists) return false;
  await ref.update({ code: newTableCode() });
  return true;
}

/** Supprime une zone et ses tables. Leurs QR Codes cessent alors de fonctionner. */
export async function deleteZone(establishmentId: string, zoneId: string): Promise<void> {
  await assertWritable();
  const inside = await tables(establishmentId).where("zoneId", "==", zoneId).get();
  const batch = db().batch();
  inside.docs.forEach((doc) => batch.delete(doc.ref));
  batch.delete(zones(establishmentId).doc(zoneId));
  await batch.commit();
}
