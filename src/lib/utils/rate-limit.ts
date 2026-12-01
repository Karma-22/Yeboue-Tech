import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";

/*
 * Un frein simple pour les points ouverts au public (ARCHITECTURE.md §12) :
 * tant d'appels par appareil et par période. Le compte est tenu en mémoire, par
 * serveur : c'est un garde-fou contre les abus, pas une barrière absolue.
 */

const calls = new Map<string, number[]>();
const MAX_KEYS = 5000;

/** Vrai si l'appel est accepté ; faux si cet appareil en a déjà fait `limit` pendant la période. */
export function allow(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (calls.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    calls.set(key, recent);
    return false;
  }
  recent.push(now);
  calls.set(key, recent);
  // La mémoire ne grossit pas sans fin : au-delà d'un seuil, on repart de zéro.
  if (calls.size > MAX_KEYS) calls.clear();
  return true;
}

const DEVICE_COOKIE = "appareil";
const DEVICE = /^[0-9a-f-]{36}$/;

/**
 * Ce qui distingue un téléphone d'un autre : un numéro au hasard, gardé dans un
 * cookie. L'adresse de connexion ne suffit pas : toutes les tables d'un même
 * Wi-Fi ont la même, et des milliers d'abonnés mobiles aussi. À n'appeler que
 * dans une action ou un point d'accès : une page ne peut pas poser de cookie.
 */
export async function deviceKey(): Promise<string> {
  const jar = await cookies();
  const known = jar.get(DEVICE_COOKIE)?.value;
  if (known && DEVICE.test(known)) return known;
  const fresh = randomUUID();
  jar.set(DEVICE_COOKIE, fresh, {
    httpOnly: true,
    sameSite: "lax",
    // En essai sur le Wi-Fi (http://192.168…), un cookie « Secure » serait refusé par le téléphone.
    secure: (await headers()).get("x-forwarded-proto") === "https",
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
  });
  return fresh;
}

/** L'empreinte d'un téléphone : c'est elle qu'une addition retient, jamais le cookie lui-même. */
export const deviceTag = (key: string) => createHash("sha256").update(key).digest("base64url").slice(0, 22);

/** L'empreinte du téléphone qui demande une page, ou `null` s'il n'a pas encore de cookie. */
export async function knownDevice(): Promise<string | null> {
  const known = (await cookies()).get(DEVICE_COOKIE)?.value;
  return known && DEVICE.test(known) ? deviceTag(known) : null;
}

/** La connexion d'où vient l'appel : son adresse. Plusieurs personnes peuvent partager la même. */
export async function clientKey(): Promise<string> {
  const forwarded = (await headers()).get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0].trim() || "local";
}
