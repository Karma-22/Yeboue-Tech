import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";
import { adminAuth } from "@/lib/firebase/admin";
import { roleOfClaims } from "./admin-roles";

/* La session (ARCHITECTURE.md §3.3) : un cookie sécurisé, lu et vérifié par le serveur à chaque page. */

const COOKIE = "session";
const DURATION_MS = 14 * 24 * 60 * 60 * 1000;

export interface Session {
  userId: string;
  email: string;
  emailVerified: boolean;
  /**
   * Le cookie porte une marque d'administration. Sert à montrer un lien ; pour
   * ouvrir quoi que ce soit, voir `requireAdmin` et `getAdmin` (admin.ts).
   */
  admin: boolean;
  /** Le moment de la connexion, en secondes. */
  authTime: number;
}

export async function startSession(idToken: string): Promise<void> {
  const value = await adminAuth().createSessionCookie(idToken, { expiresIn: DURATION_MS });
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURATION_MS / 1000,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/** La session de la requête en cours, ou `null`. Lue une seule fois par requête. */
export const getSession = cache(async (): Promise<Session | null> => {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  try {
    const claims = await adminAuth().verifySessionCookie(value);
    return {
      userId: claims.uid,
      email: claims.email ?? "",
      emailVerified: claims.email_verified === true,
      admin: roleOfClaims(claims) !== null,
      authTime: claims.auth_time,
    };
  } catch {
    // Cookie expiré ou falsifié : comme s'il n'y en avait pas.
    return null;
  }
});
