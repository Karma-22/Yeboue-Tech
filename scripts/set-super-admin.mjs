// Donne (ou retire) la marque « super-administrateur » à un compte (ARCHITECTURE.md §3.2).
//
//   npm run admin -- vous@exemple.com            en local, sur les émulateurs
//   npm run admin -- vous@exemple.com --prod     sur le vrai projet
//   npm run admin -- vous@exemple.com --retirer
//   npm run admin -- vous@exemple.com --prod --code   un code de secours, si l'e-mail n'arrive pas
//
// Le compte doit déjà exister, et son adresse être confirmée. Après la commande,
// déconnectez-vous puis reconnectez-vous : la marque est lue à la connexion.
//
// Avec --prod, la clé du vrai projet vient de .env.production.local s'il existe,
// sinon du fichier .json rangé dans le dossier « cles-secretes », à côté du
// projet (jamais dedans : le dépôt est public). Elle n'est jamais affichée.

import { createHash, randomInt } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const args = process.argv.slice(2);
const email = args.find((value) => !value.startsWith("--"));
const production = args.includes("--prod");
const remove = args.includes("--retirer");
const rescue = args.includes("--code");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function stop(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

/** La clé du vrai projet. Rien de ce qu'elle contient n'est affiché, même en cas d'erreur. */
function productionKey() {
  const env = path.join(root, ".env.production.local");
  if (existsSync(env)) {
    const values = parseEnv(readFileSync(env, "utf8"));
    return {
      projectId: values.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: values.FIREBASE_CLIENT_EMAIL,
      privateKey: values.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    };
  }
  const folder = path.resolve(root, "..", "cles-secretes");
  const files = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith(".json")) : [];
  if (files.length !== 1) stop(`Je cherche un seul fichier .json dans ${folder} : il y en a ${files.length}.`);
  try {
    const key = JSON.parse(readFileSync(path.join(folder, files[0]), "utf8"));
    return { projectId: key.project_id, clientEmail: key.client_email, privateKey: key.private_key };
  } catch {
    return stop(`Le fichier rangé dans ${folder} ne se lit pas comme une clé Firebase.`);
  }
}

/**
 * Le code que l'administration demande sur un nouvel appareil, quand l'e-mail
 * n'arrive pas. Le même que celui de src/lib/auth/codes.ts : dix minutes, cinq essais.
 */
async function rescueCode(user) {
  if (user.customClaims?.superAdmin !== true) stop(`${user.email} n'est pas super-administrateur.`);
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const now = Date.now();
  await getFirestore()
    .collection("emailCodes")
    .doc(`${user.uid}_admin`)
    .set({
      codeHash: createHash("sha256").update(`${user.uid}:admin:${code}`).digest("hex"),
      expiresAt: now + 10 * 60 * 1000,
      attempts: 0,
      lastSentAt: now,
      sentCount: 1,
      windowStart: now,
    });
  console.log(`\nVotre code de secours : ${code}\nIl est valable 10 minutes. Saisissez-le sur la page qui vous demande un code, sans en redemander un autre.\n`);
}

if (!email) stop("Indiquez l'adresse e-mail du compte :  npm run admin -- vous@exemple.com");

if (production) {
  // Jamais les émulateurs par mégarde quand on vise le vrai projet.
  delete process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const key = productionKey();
  if (!key.projectId || key.projectId.startsWith("demo-") || !key.clientEmail || !key.privateKey) {
    stop("La clé du vrai projet est incomplète.");
  }
  initializeApp({ credential: cert(key) });
} else {
  Object.assign(process.env, parseEnv(readFileSync(path.join(root, ".env.development"), "utf8")));
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId?.startsWith("demo-")) {
    stop("En local, le projet doit être un projet de démonstration (demo-…). Pour le vrai projet, ajoutez --prod.");
  }
  initializeApp({ projectId });
}

const where = production ? "vrai projet" : "émulateurs";
try {
  const user = await getAuth().getUserByEmail(email);
  if (rescue) {
    await rescueCode(user);
    process.exit(0);
  }
  // Sans adresse confirmée, rien ne prouve que ce compte appartient à la personne qui a cette adresse.
  if (!remove && !user.emailVerified) stop("L'adresse de ce compte n'est pas encore confirmée : il faut d'abord entrer le code reçu par e-mail.");
  await getAuth().setCustomUserClaims(user.uid, { ...user.customClaims, superAdmin: !remove });
  // Le droit retiré, ses connexions en cours sont fermées aussi.
  if (remove) await getAuth().revokeRefreshTokens(user.uid);
  console.log(
    `\n${email} ${remove ? "n'est plus" : "est maintenant"} super-administrateur (${where}).\nDéconnectez-vous puis reconnectez-vous pour que cela prenne effet.\n`,
  );
} catch (error) {
  stop(
    error?.code === "auth/user-not-found"
      ? `Aucun compte n'a l'adresse ${email} (${where}). Créez-le d'abord sur la page Inscription.`
      : `Impossible : ${error?.message ?? error}\n${production ? "Vérifiez votre connexion Internet." : "Les émulateurs sont-ils lancés ?"}`,
  );
}
