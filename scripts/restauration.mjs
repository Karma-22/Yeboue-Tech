// Recharge une sauvegarde dans la base (REPONSES.md, section J).
//
//   node scripts/restauration.mjs <fichier>                        dans les émulateurs, sans risque, pour vérifier
//   node scripts/restauration.mjs <fichier> --projet demo-essai    dans un autre projet de démonstration des émulateurs
//   node scripts/restauration.mjs <fichier> --prod --oui           dans le vrai projet
//
//   --essai     montre ce qui serait rechargé, sans rien écrire
//   --comptes   recrée aussi les comptes disparus. Ils reviennent sans mot de passe :
//               leurs propriétaires passent par « Mot de passe oublié ».
//
// Chaque document de la sauvegarde est remis tel qu'il était. Les documents créés
// après la sauvegarde ne sont pas touchés. La restauration passe même quand
// l'alarme a verrouillé la base ; il faut ensuite lever le verrou :
//   node scripts/verrou.mjs --lever --prod

import { readFileSync } from "node:fs";
import path from "node:path";
import { collectionOf, decodeValue, parseContent, passphrase, unseal } from "./lib/archive.mjs";
import { connect, fail, loadBackupPassphrase, option } from "./lib/connexion.mjs";

const args = process.argv.slice(2);
loadBackupPassphrase();
const file = args.find((value, index) => !value.startsWith("--") && args[index - 1] !== "--projet");
const production = args.includes("--prod");
const dryRun = args.includes("--essai");
const withAccounts = args.includes("--comptes");

if (!file) fail("Indiquez le fichier de sauvegarde :  node scripts/restauration.mjs sauvegardes/sauvegarde-….ytsv");

let content;
try {
  content = parseContent(unseal(readFileSync(path.resolve(file)), passphrase()));
} catch (error) {
  fail(error.message);
}
const { header, documents, users } = content;

const counts = {};
for (const entry of documents) counts[collectionOf(entry.p)] = (counts[collectionOf(entry.p)] ?? 0) + 1;
console.log(`\nSauvegarde du projet « ${header.projet} », faite le ${header.date}.`);
console.log(`${documents.length} documents et ${users.length} comptes :`);
for (const [name, count] of Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))) {
  console.log(`  ${name.padEnd(16)} ${count}`);
}

if (dryRun) {
  console.log("\nEssai seulement : rien n'a été écrit.\n");
  process.exit(0);
}
if (production && !args.includes("--oui")) {
  fail(
    "C'est le vrai projet : les documents ci-dessus vont être remis tels qu'ils étaient à la date de la sauvegarde.\n" +
      "Si c'est bien ce que vous voulez, relancez la même commande en ajoutant --oui.",
  );
}

const { db, auth, projectId } = connect({ production, projectOverride: option(args, "--projet") });
if (production && projectId !== header.projet) {
  fail(`Cette sauvegarde vient du projet « ${header.projet} », mais les clés ouvrent « ${projectId} ». Rien n'a été écrit.`);
}

try {
  const writer = db.bulkWriter();
  let failed = 0;
  writer.onWriteError((error) => {
    if (error.failedAttempts < 5) return true;
    failed += 1;
    console.error(`  échec : ${error.documentRef.path} (${error.message})`);
    return false;
  });
  for (const entry of documents) void writer.set(db.doc(entry.p), decodeValue(entry.d, db));
  await writer.close();
  console.log(`\n${documents.length - failed} documents rechargés dans « ${projectId} »${failed ? `, ${failed} en échec` : ""}.`);

  if (withAccounts) {
    let created = 0;
    for (const user of users) {
      const exists = await auth.getUser(user.uid).then(
        () => true,
        () => false,
      );
      if (exists) continue;
      await auth.createUser({
        uid: user.uid,
        email: user.email ?? undefined,
        emailVerified: user.emailVerified,
        disabled: user.disabled,
        displayName: user.displayName ?? undefined,
        phoneNumber: user.phoneNumber ?? undefined,
      });
      if (user.customClaims) await auth.setCustomUserClaims(user.uid, user.customClaims);
      created += 1;
    }
    console.log(`${created} comptes recréés (sans mot de passe : « Mot de passe oublié » au premier passage).`);
  }

  console.log(
    production
      ? "\nSi l'alarme avait verrouillé la base, levez le verrou :  node scripts/verrou.mjs --lever --prod\n"
      : "\nVérifiez le résultat dans l'interface des émulateurs : http://127.0.0.1:4000/firestore\n",
  );
  if (failed) process.exit(1);
} catch (error) {
  fail(`Restauration impossible : ${error?.message ?? error}${production ? "" : "\nLes émulateurs sont-ils lancés ?"}`);
}
