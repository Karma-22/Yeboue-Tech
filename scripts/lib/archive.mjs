// Le format des sauvegardes (REPONSES.md, section J).
//
// Le contenu est une suite de lignes JSON : une ligne d'en-tête, puis une ligne
// par document ({ p: chemin, d: données }) et une ligne par compte ({ u: compte }).
// Il est compressé, puis chiffré en AES-256-GCM avec une clé tirée du mot de
// passe BACKUP_PASSPHRASE : sans ce mot de passe, le fichier est illisible,
// et la moindre modification du fichier est détectée à l'ouverture.

import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { DocumentReference, GeoPoint, Timestamp } from "firebase-admin/firestore";

export const FORMAT = "yeboue-tech/sauvegarde";
export const EXTENSION = ".ytsv";
const MAGIC = Buffer.from("YTSAUV1");
const SALT_BYTES = 16;
const IV_BYTES = 12;
const TAG_BYTES = 16;
// Lent exprès (environ 0,1 s) : essayer des millions de mots de passe coûterait des années.
const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const MIN_PASSPHRASE_LENGTH = 20;

/** Le mot de passe des sauvegardes, ou une explication s'il manque. */
export function passphrase() {
  const value = process.env.BACKUP_PASSPHRASE ?? "";
  if (value.length < MIN_PASSPHRASE_LENGTH) {
    throw new Error(
      `BACKUP_PASSPHRASE manque ou est trop court (${MIN_PASSPHRASE_LENGTH} caractères au moins). ` +
        "Générez-en un avec « npm run secret » et gardez-en une copie hors de l'ordinateur : sans lui, aucune sauvegarde ne s'ouvre.",
    );
  }
  return value;
}

function keyFrom(secret, salt) {
  return scryptSync(secret, salt, 32, SCRYPT);
}

/** Compresse puis chiffre. */
export function seal(plain, secret) {
  const salt = randomBytes(SALT_BYTES);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(secret, salt), iv);
  const body = Buffer.concat([cipher.update(gzipSync(plain)), cipher.final()]);
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), body]);
}

/** Déchiffre puis décompresse. Refuse un mauvais mot de passe ou un fichier modifié. */
export function unseal(sealed, secret) {
  if (!sealed.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error("Ce fichier n'est pas une sauvegarde Yéboué Tech.");
  let at = MAGIC.length;
  const salt = sealed.subarray(at, (at += SALT_BYTES));
  const iv = sealed.subarray(at, (at += IV_BYTES));
  const tag = sealed.subarray(at, (at += TAG_BYTES));
  const decipher = createDecipheriv("aes-256-gcm", keyFrom(secret, salt), iv);
  decipher.setAuthTag(tag);
  let compressed;
  try {
    compressed = Buffer.concat([decipher.update(sealed.subarray(at)), decipher.final()]);
  } catch {
    throw new Error("Impossible d'ouvrir la sauvegarde : le mot de passe est faux, ou le fichier a été abîmé.");
  }
  return gunzipSync(compressed);
}

/** Les valeurs de Firestore qui n'existent pas en JSON reçoivent une étiquette « $t ». */
export function encodeValue(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : { $t: "num", v: String(value) };
  if (typeof value !== "object") return value;
  if (value instanceof Timestamp) return { $t: "date", s: value.seconds, n: value.nanoseconds };
  if (value instanceof GeoPoint) return { $t: "geo", lat: value.latitude, lng: value.longitude };
  if (value instanceof DocumentReference) return { $t: "ref", p: value.path };
  if (value instanceof Uint8Array) return { $t: "bytes", b: Buffer.from(value).toString("base64") };
  if (Array.isArray(value)) return value.map(encodeValue);
  const out = {};
  for (const [key, inner] of Object.entries(value)) out[key] = encodeValue(inner);
  // Une vraie donnée qui aurait elle-même une clé « $t » est emballée, pour ne pas la confondre.
  return "$t" in value ? { $t: "map", v: out } : out;
}

/** L'inverse de `encodeValue`. `db` sert à recréer les liens vers d'autres documents. */
export function decodeValue(value, db) {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((inner) => decodeValue(inner, db));
  switch (value.$t) {
    case "num":
      return Number(value.v);
    case "date":
      return new Timestamp(value.s, value.n);
    case "geo":
      return new GeoPoint(value.lat, value.lng);
    case "ref":
      return db.doc(value.p);
    case "bytes":
      return Buffer.from(value.b, "base64");
    case "map":
      return decodeMap(value.v, db);
    default:
      return decodeMap(value, db);
  }
}

function decodeMap(map, db) {
  const out = {};
  for (const [key, inner] of Object.entries(map)) out[key] = decodeValue(inner, db);
  return out;
}

/** Lit le contenu déchiffré : l'en-tête, les documents et les comptes. */
export function parseContent(plain) {
  const lines = plain.toString("utf8").split("\n").filter(Boolean);
  const header = JSON.parse(lines[0]);
  if (header.format !== FORMAT) throw new Error("Ce fichier n'est pas une sauvegarde Yéboué Tech.");
  const documents = [];
  const users = [];
  for (const line of lines.slice(1)) {
    const entry = JSON.parse(line);
    if (entry.p) documents.push(entry);
    else if (entry.u) users.push(entry.u);
  }
  if (documents.length !== header.documents || users.length !== header.comptes) {
    throw new Error("La sauvegarde est incomplète : il manque des lignes par rapport à son en-tête.");
  }
  return { header, documents, users };
}

/** Le nom de la collection d'un document : « establishments/x/orders/y » → « orders ». */
export function collectionOf(documentPath) {
  const parts = documentPath.split("/");
  return parts[parts.length - 2];
}
