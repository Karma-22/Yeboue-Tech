// Branche les scripts sur Firebase (REPONSES.md, section J).
//
//   sans option   les émulateurs, avec le projet de démonstration de .env.development
//                 (ou un autre projet « demo-… » choisi avec --projet)
//   --prod        le vrai projet. Les clés viennent de .env.production.local s'il existe,
//                 sinon des variables déjà présentes, comme sur GitHub :
//                 FIREBASE_SERVICE_ACCOUNT (le contenu entier du fichier de clé .json),
//                 ou NEXT_PUBLIC_FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

/** La valeur qui suit une option : `--dossier sauvegardes` → « sauvegardes ». */
export function option(args, name) {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
}

function loadFile(file) {
  if (existsSync(file)) Object.assign(process.env, parseEnv(readFileSync(file, "utf8")));
}

/** BACKUP_PASSPHRASE peut être rangé dans .env.production.local, à côté des clés du vrai projet. */
export function loadBackupPassphrase() {
  if (process.env.BACKUP_PASSPHRASE) return;
  const file = path.join(root, ".env.production.local");
  if (!existsSync(file)) return;
  const value = parseEnv(readFileSync(file, "utf8")).BACKUP_PASSPHRASE;
  if (value) process.env.BACKUP_PASSPHRASE = value;
}

function productionCredentials() {
  const fromJson = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (fromJson) {
    let account;
    try {
      account = JSON.parse(fromJson);
    } catch {
      fail("FIREBASE_SERVICE_ACCOUNT n'est pas un JSON valide : collez le contenu entier du fichier de clé, accolades comprises.");
    }
    return { projectId: account.project_id, clientEmail: account.client_email, privateKey: account.private_key };
  }
  return {
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  };
}

/** Ouvre Firebase et rend la base, les comptes et le nom du projet. */
export function connect({ production, projectOverride }) {
  if (production) {
    loadFile(path.join(root, ".env.production.local"));
    // Jamais les émulateurs par mégarde quand on vise le vrai projet.
    for (const key of ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"]) {
      delete process.env[key];
    }
    const { projectId, clientEmail, privateKey } = productionCredentials();
    if (!projectId || !clientEmail || !privateKey) {
      fail(
        "Les clés du vrai projet manquent. Il faut, dans .env.production.local ou dans les secrets de GitHub :\n" +
          "FIREBASE_SERVICE_ACCOUNT, ou NEXT_PUBLIC_FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY.",
      );
    }
    if (projectId.startsWith("demo-")) fail("--prod vise le vrai projet, mais les clés sont celles d'un projet de démonstration.");
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
    return { db: getFirestore(), auth: getAuth(), projectId, production: true };
  }

  loadFile(path.join(root, ".env.development"));
  const projectId = projectOverride ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId?.startsWith("demo-")) {
    fail("En local, seul un projet de démonstration (demo-…) est accepté. Pour le vrai projet, ajoutez --prod.");
  }
  process.env.GCLOUD_PROJECT = projectId;
  initializeApp({ projectId });
  return { db: getFirestore(), auth: getAuth(), projectId, production: false };
}
