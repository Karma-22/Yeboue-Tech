import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { UserRecord } from "firebase-admin/auth";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDevice, saveAdminDevice, touchDevice } from "@/lib/db/team";
import { adminAuth } from "@/lib/firebase/admin";
import { describeDevice } from "@/lib/utils/device";
import { ADMIN_DEVICE_MS, ADMIN_SESSION_MS, adminCan, roleOfClaims, type AdminRight, type AdminRole } from "./admin-roles";
import { getSession, type Session } from "./session-core";

/*
 * Qui peut ouvrir l'administration (ARCHITECTURE.md §3.2). Trois contrôles, à
 * chaque demande :
 * 1. le compte porte la marque, **maintenant** (elle est relue sur le compte :
 *    un droit retiré, un mot de passe changé, un compte bloqué comptent tout de suite) ;
 * 2. l'appareil a prouvé, par un code reçu par e-mail, qu'il est celui de cette personne ;
 * 3. la connexion a moins de douze heures.
 */

const COOKIE = "admin-appareil";

export interface Admin {
  session: Session;
  role: AdminRole;
  name: string;
  deviceId: string;
}

export interface AdminGate {
  session: Session;
  role: AdminRole;
  record: UserRecord;
  /** L'appareil est reconnu. */
  trusted: boolean;
  /** La connexion est récente. */
  fresh: boolean;
  deviceId: string;
}

const fingerprint = (token: string) => createHash("sha256").update(token).digest("hex").slice(0, 40);

/** Où en est la personne connectée devant la porte de l'administration. `null` : elle n'a rien à y faire. */
export const adminGate = cache(async (): Promise<AdminGate | null> => {
  const session = await getSession();
  if (!session?.admin || !session.emailVerified) return null;
  let record: UserRecord;
  try {
    record = await adminAuth().getUser(session.userId);
  } catch {
    return null;
  }
  const role = roleOfClaims(record.customClaims);
  const validAfter = record.tokensValidAfterTime ? Math.floor(Date.parse(record.tokensValidAfterTime) / 1000) : 0;
  if (!role || !record.emailVerified || record.disabled || session.authTime < validAfter) return null;

  const now = Date.now();
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  const device = token ? await getDevice(fingerprint(token)) : null;
  const trusted = device !== null && device.userId === session.userId && device.expiresAt > now;
  if (trusted) await touchDevice(device, now);
  return { session, role, record, trusted, fresh: now - session.authTime * 1000 < ADMIN_SESSION_MS, deviceId: device?.id ?? "" };
});

/** L'administrateur qui fait cette demande, porte franchie ; sinon `null`. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const gate = await adminGate();
  if (!gate || !gate.trusted || !gate.fresh) return null;
  return { session: gate.session, role: gate.role, name: gate.record.displayName || gate.session.email, deviceId: gate.deviceId };
});

/**
 * À appeler en tête de **chaque** page et de chaque action d'administration, avant
 * toute lecture : Next.js calcule la page en même temps que son cadre, donc un
 * contrôle posé dans le cadre seul laisse partir les données (pages.test.ts le vérifie).
 */
export async function requireAdmin(right: AdminRight): Promise<Admin> {
  const session = await getSession();
  if (!session) redirect("/connexion");
  const gate = await adminGate();
  if (!gate) redirect("/app");
  const admin = await getAdmin();
  if (!admin) redirect("/acces-admin");
  if (!adminCan(admin.role, right)) redirect(right === "home" ? "/app" : "/admin");
  return admin;
}

/** Le code était bon : cet appareil est reconnu pendant trente jours. Rend son nom, pour prévenir par e-mail. */
export async function trustDevice(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const label = describeDevice((await headers()).get("user-agent") ?? "");
  const now = Date.now();
  await saveAdminDevice({ id: fingerprint(token), userId, label, createdAt: now, lastSeenAt: now, expiresAt: now + ADMIN_DEVICE_MS });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_DEVICE_MS / 1000,
  });
  return label;
}
