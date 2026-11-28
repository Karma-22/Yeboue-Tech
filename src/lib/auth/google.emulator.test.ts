import { afterAll, describe, expect, it } from "vitest";
import { getUser } from "@/lib/db/users";
import { adminAuth } from "@/lib/firebase/admin";
import { checkGoogleToken, ensureGoogleProfile, GOOGLE_SIGN_IN_MAX_AGE_S } from "./google";
import { signInWithPassword } from "./identity";

/*
 * La connexion par Google (ARCHITECTURE.md §17), essayée sur l'émulateur des
 * comptes : il accepte un faux jeton Google, ce qui évite d'ouvrir la vraie fenêtre.
 */

const run = Date.now().toString(36);
const created: string[] = [];

afterAll(async () => {
  await Promise.all(created.map((uid) => adminAuth().deleteUser(uid).catch(() => {})));
});

/** Se connecte « avec Google » auprès de l'émulateur ; rend le jeton que le navigateur remettrait au serveur. */
async function googleToken(profile: { sub: string; email: string; name?: string; email_verified?: boolean }) {
  const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const idToken = JSON.stringify({ email_verified: true, ...profile });
  const response = await fetch(`http://${host}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      postBody: `id_token=${encodeURIComponent(idToken)}&providerId=google.com`,
      requestUri: "http://localhost",
      returnSecureToken: true,
    }),
  });
  const json = (await response.json()) as { idToken: string; localId: string };
  created.push(json.localId);
  return json;
}

describe("la connexion par Google", () => {
  it("accepte un jeton Google récent, puis crée la fiche une seule fois", async () => {
    const { idToken, localId } = await googleToken({
      sub: `g-${run}-1`,
      email: `awa-${run}@gmail.com`,
      name: "Awa Marie Koné",
    });

    const check = await checkGoogleToken(idToken);
    expect(check.ok).toBe(true);
    if (!check.ok) return;

    const profile = await ensureGoogleProfile(check.claims);
    expect(profile).toMatchObject({
      id: localId,
      firstName: "Awa",
      lastName: "Marie Koné",
      email: `awa-${run}@gmail.com`,
      phone: "",
    });

    // Deuxième connexion : la fiche existante est gardée telle quelle.
    await ensureGoogleProfile({ ...check.claims, name: "Autre Nom" });
    expect((await getUser(localId))?.firstName).toBe("Awa");
  });

  it("salue par le début de l'adresse quand Google ne donne pas de nom", async () => {
    const { idToken } = await googleToken({ sub: `g-${run}-2`, email: `kofi-${run}@gmail.com` });
    const check = await checkGoogleToken(idToken);
    if (!check.ok) throw new Error(check.reason);
    expect((await ensureGoogleProfile(check.claims)).firstName).toBe(`kofi-${run}`);
  });

  it("refuse une connexion trop ancienne", async () => {
    const { idToken } = await googleToken({ sub: `g-${run}-3`, email: `vieux-${run}@gmail.com` });
    const later = Date.now() + (GOOGLE_SIGN_IN_MAX_AGE_S + 60) * 1000;
    expect(await checkGoogleToken(idToken, later)).toEqual({ ok: false, reason: "stale" });
  });

  it("refuse une adresse que Google n'a pas vérifiée", async () => {
    const { idToken } = await googleToken({
      sub: `g-${run}-4`,
      email: `doute-${run}@exemple.ci`,
      email_verified: false,
    });
    expect(await checkGoogleToken(idToken)).toEqual({ ok: false, reason: "unverified" });
  });

  it("refuse un jeton obtenu par mot de passe, et un jeton inventé", async () => {
    const email = `mdp-${run}@exemple.ci`;
    const user = await adminAuth().createUser({ email, password: "un-mot-de-passe" });
    created.push(user.uid);
    const idToken = await signInWithPassword(email, "un-mot-de-passe");

    expect(await checkGoogleToken(idToken)).toEqual({ ok: false, reason: "not-google" });
    expect(await checkGoogleToken("pas-un-jeton")).toEqual({ ok: false, reason: "invalid" });
  });
});
