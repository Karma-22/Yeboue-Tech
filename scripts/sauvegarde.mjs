// Sauvegarde chiffrée de toute la base (REPONSES.md, section J).
//
//   node scripts/sauvegarde.mjs                       les émulateurs → dossier sauvegardes/
//   node scripts/sauvegarde.mjs --prod                le vrai projet (.env.production.local, ou les secrets de GitHub)
//   node scripts/sauvegarde.mjs --dossier <chemin>    où ranger le fichier
//   node scripts/sauvegarde.mjs --verifier <fichier>  ouvre une sauvegarde et dit ce qu'elle contient, sans rien écrire
//
// Chaque nuit, GitHub la lance tout seul (.github/workflows/sauvegarde.yml) et
// garde chaque fichier 30 jours. Le fichier contient tous les documents de
// Firestore et la liste des comptes (sans les mots de passe, que Firebase ne
// donne pas). Il est chiffré avec BACKUP_PASSPHRASE : sans lui, il est illisible.
//
// Ce qui n'est pas sauvegardé : les codes e-mail (ils ne vivent que 10 minutes),
// l'état de l'alarme, et les photos (elles sont dans Firebase Storage).

import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  collectionOf,
  decodeValue,
  encodeValue,
  EXTENSION,
  FORMAT,
  parseContent,
  passphrase,
  seal,
  unseal,
} from "./lib/archive.mjs";
import { connect, fail, loadBackupPassphrase, option, root } from "./lib/connexion.mjs";

const args = process.argv.slice(2);
loadBackupPassphrase();
// Sur GitHub, le journal de la tâche est public (le dépôt l'est) : on n'y écrit aucun chiffre.
const quiet = process.env.CI === "true";

/** Les collections laissées de côté. */
const SKIPPED = new Set(["emailCodes", "system", "adminDevices", "siteErrors", "platformStats"]);
/**
 * Les collections dont les documents ont des sous-collections (ARCHITECTURE.md §5).
 * Une nouvelle sous-collection rangée ailleurs que sous un établissement doit être ajoutée ici.
 */
const WITH_SUBCOLLECTIONS = new Set(["establishments"]);
const KNOWN_SUBCOLLECTIONS = ["members", "categories", "items", "zones", "tables", "tabs", "orders", "reviews", "stats"];
/**
 * Lire toute la base coûte une lecture par document. L'offre gratuite de Firebase
 * en permet 50 000 par jour : au-delà de 40 000 documents, on s'arrête plutôt que
 * de bloquer le site jusqu'au lendemain. Il sera temps de passer aux sauvegardes
 * gérées par Firebase (REPONSES.md, section J).
 */
const MAX_DOCUMENTS = 40_000;

function report(lines) {
  if (!quiet) console.log(lines.join("\n"));
}

function countsTable(counts) {
  return Object.entries(counts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, count]) => `  ${name.padEnd(16)} ${count}`);
}

/** Ouvre le fichier, déchiffre, relit chaque ligne : la preuve que la sauvegarde se restaure. */
function verify(file) {
  const { header, documents, users } = parseContent(unseal(readFileSync(file), passphrase()));
  // Chaque valeur doit pouvoir être reconstruite ; un faux « db » suffit pour les liens entre documents.
  const fakeDb = { doc: (documentPath) => documentPath };
  for (const entry of documents) decodeValue(entry.d, fakeDb);
  const counts = {};
  for (const entry of documents) counts[collectionOf(entry.p)] = (counts[collectionOf(entry.p)] ?? 0) + 1;
  return { header, documents: documents.length, users: users.length, counts };
}

const toCheck = option(args, "--verifier");
if (toCheck) {
  try {
    const result = verify(path.resolve(toCheck));
    report([
      `\nLa sauvegarde s'ouvre et se lit en entier.`,
      `Projet : ${result.header.projet}   date : ${result.header.date}`,
      `${result.documents} documents, ${result.users} comptes :`,
      ...countsTable(result.counts),
      "",
    ]);
    if (quiet) console.log("La sauvegarde s'ouvre et se lit en entier.");
  } catch (error) {
    fail(error.message);
  }
  process.exit(0);
}

try {
  passphrase();
} catch (error) {
  fail(error.message);
}

const production = args.includes("--prod");
const { db, auth, projectId } = connect({ production });

async function estimate() {
  const roots = (await db.listCollections()).map((collection) => collection.id);
  const ids = [...new Set([...roots, ...KNOWN_SUBCOLLECTIONS])].filter((id) => !SKIPPED.has(id));
  const counts = await Promise.all(ids.map(async (id) => (await db.collectionGroup(id).count().get()).data().count));
  return counts.reduce((sum, count) => sum + count, 0);
}

async function exportCollection(collection, lines, counts) {
  if (SKIPPED.has(collection.id)) return;
  const parents = [];
  for await (const snapshot of collection.stream()) {
    lines.push(JSON.stringify({ p: snapshot.ref.path, d: encodeValue(snapshot.data()) }));
    counts[collection.id] = (counts[collection.id] ?? 0) + 1;
    if (WITH_SUBCOLLECTIONS.has(collection.id)) parents.push(snapshot.ref);
  }
  for (const parent of parents) {
    for (const sub of await parent.listCollections()) await exportCollection(sub, lines, counts);
  }
}

async function exportUsers(lines) {
  let count = 0;
  let pageToken;
  do {
    const page = await auth.listUsers(1000, pageToken);
    for (const user of page.users) {
      lines.push(
        JSON.stringify({
          u: {
            uid: user.uid,
            email: user.email ?? null,
            emailVerified: user.emailVerified,
            disabled: user.disabled,
            displayName: user.displayName ?? null,
            phoneNumber: user.phoneNumber ?? null,
            customClaims: user.customClaims ?? null,
            createdAt: user.metadata.creationTime,
          },
        }),
      );
      count += 1;
    }
    pageToken = page.pageToken;
  } while (pageToken);
  return count;
}

try {
  const total = await estimate();
  if (total > MAX_DOCUMENTS && !args.includes("--sans-limite")) {
    fail(
      `La base compte environ ${total} documents : la lire en entier dépasserait l'offre gratuite de Firebase.\n` +
        "Passez aux sauvegardes gérées par Firebase (REPONSES.md, section J), ou relancez avec --sans-limite.",
    );
  }

  const started = Date.now();
  const body = [];
  const counts = {};
  for (const collection of await db.listCollections()) await exportCollection(collection, body, counts);
  const documents = body.length;
  const users = await exportUsers(body);

  const header = { format: FORMAT, version: 1, projet: projectId, date: new Date().toISOString(), documents, comptes: users };
  const plain = Buffer.from([JSON.stringify(header), ...body].join("\n") + "\n", "utf8");

  const folder = path.resolve(root, option(args, "--dossier") ?? "sauvegardes");
  mkdirSync(folder, { recursive: true });
  const stamp = header.date.slice(0, 16).replace(/[:T]/g, "-");
  const file = path.join(folder, `sauvegarde-${projectId}-${stamp}${EXTENSION}`);
  writeFileSync(file, seal(plain, passphrase()));
  // « Santé du site » montre l'heure de la dernière sauvegarde. Si cette note échoue, la sauvegarde, elle, est faite.
  await db.collection("system").doc("backup").set({ at: Date.now(), documents }).catch(() => undefined);

  // On relit tout de suite ce qu'on vient d'écrire : une sauvegarde qui ne s'ouvre pas ne sert à rien.
  const check = verify(file);
  if (check.documents !== documents || check.users !== users) fail("La sauvegarde relue ne correspond pas à ce qui a été écrit.");

  report([
    `\nSauvegarde faite et vérifiée (${production ? "vrai projet" : "émulateurs"}, ${Math.round((Date.now() - started) / 1000)} s).`,
    `Fichier : ${path.relative(root, file)} (${Math.ceil(statSync(file).size / 1024)} Ko, chiffré)`,
    `${documents} documents, ${users} comptes :`,
    ...countsTable(counts),
    "",
  ]);
  if (quiet) console.log("Sauvegarde faite, chiffrée et vérifiée.");
} catch (error) {
  fail(`Sauvegarde impossible : ${error?.message ?? error}${production ? "" : "\nLes émulateurs sont-ils lancés ?"}`);
}
