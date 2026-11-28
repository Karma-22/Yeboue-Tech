// Le verrou de la base (REPONSES.md, section J).
//
//   node scripts/verrou.mjs            dit si la base est verrouillée (émulateurs)
//   node scripts/verrou.mjs --poser    verrouille à la main : plus rien ne s'écrit depuis le site
//   node scripts/verrou.mjs --lever    déverrouille ; l'alarme repart des chiffres du moment
//   ajouter --prod pour le vrai projet
//
// L'alarme pose le verrou toute seule quand des données disparaissent. On le lève
// une fois la cause trouvée et la sauvegarde rechargée (scripts/restauration.mjs).

import { connect, fail } from "./lib/connexion.mjs";

const args = process.argv.slice(2);
const production = args.includes("--prod");
const { db } = connect({ production });
const system = db.collection("system");
const where = production ? "vrai projet" : "émulateurs";

try {
  if (args.includes("--lever")) {
    // Le comptage de référence est effacé aussi : sinon l'alarme comparerait à la base d'avant la chute.
    await Promise.all([system.doc("lock").delete(), system.doc("watch").delete()]);
    console.log(`\nVerrou levé (${where}). Le site peut de nouveau écrire ; l'alarme repart des chiffres du moment.\n`);
  } else if (args.includes("--poser")) {
    await system.doc("lock").set({ active: true, reason: "Verrou posé à la main.", since: Date.now() });
    console.log(`\nBase verrouillée (${where}) : plus rien ne s'écrit ni ne s'efface depuis le site. Les menus restent visibles.\n`);
  } else {
    const lock = await system.doc("lock").get();
    if (lock.exists && lock.get("active") === true) {
      const { reason, since, before } = lock.data();
      console.log(`\nLa base est VERROUILLÉE (${where}) depuis le ${new Date(since).toLocaleString("fr-FR")}.`);
      console.log(`Raison : ${reason}`);
      if (before) console.log("Chiffres juste avant la chute :", before);
      console.log("Pour lever le verrou :  node scripts/verrou.mjs --lever" + (production ? " --prod" : "") + "\n");
    } else {
      console.log(`\nLa base est ouverte (${where}).\n`);
    }
  }
} catch (error) {
  fail(`Impossible : ${error?.message ?? error}${production ? "" : "\nLes émulateurs sont-ils lancés ?"}`);
}
