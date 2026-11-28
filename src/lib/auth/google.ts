import "server-only";

import type { DecodedIdToken } from "firebase-admin/auth";
import type { UserProfile } from "@/lib/db/types";
import { createUser, getUser } from "@/lib/db/users";
import { adminAuth } from "@/lib/firebase/admin";
import { splitName } from "./names";

/*
 * La connexion par Google (ARCHITECTURE.md §17) : le navigateur ouvre la
 * fenêtre de Google et remet au serveur le jeton obtenu. Le serveur ne le
 * croit qu'après l'avoir vérifié lui-même.
 */

/** Au-delà, la connexion est jugée trop ancienne pour ouvrir une session : le jeton a pu être volé. */
export const GOOGLE_SIGN_IN_MAX_AGE_S = 5 * 60;

export type GoogleCheck =
  | { ok: true; claims: DecodedIdToken }
  | { ok: false; reason: "invalid" | "not-google" | "stale" | "unverified" };

/** Vérifie que le jeton est authentique, qu'il vient d'une connexion par Google récente et d'une adresse vérifiée. */
export async function checkGoogleToken(idToken: string, now = Date.now()): Promise<GoogleCheck> {
  let claims: DecodedIdToken;
  try {
    claims = await adminAuth().verifyIdToken(idToken, true);
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (claims.firebase.sign_in_provider !== "google.com") return { ok: false, reason: "not-google" };
  if (now / 1000 - claims.auth_time > GOOGLE_SIGN_IN_MAX_AGE_S) return { ok: false, reason: "stale" };
  if (!claims.email || claims.email_verified !== true) return { ok: false, reason: "unverified" };
  return { ok: true, claims };
}

/** La fiche du compte. À la première connexion par Google, elle est créée à partir du nom donné par Google. */
export async function ensureGoogleProfile(claims: DecodedIdToken): Promise<UserProfile> {
  const existing = await getUser(claims.uid);
  if (existing) return existing;

  const email = claims.email ?? "";
  const name = splitName(typeof claims.name === "string" ? claims.name : "");
  const profile: UserProfile = {
    id: claims.uid,
    // Sans nom chez Google, on salue la personne par le début de son adresse.
    firstName: name.firstName || email.split("@")[0],
    lastName: name.lastName,
    email,
    // Google ne donne pas le téléphone : le numéro WhatsApp est demandé à la création de l'établissement.
    phone: "",
    establishmentIds: [],
    createdAt: Date.now(),
  };
  await createUser(profile);
  return profile;
}
