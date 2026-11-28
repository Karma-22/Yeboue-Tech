"use client";

import { useEffect, useState, useTransition } from "react";
import type { Auth } from "firebase/auth";
import { signInWithGoogle } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";

/*
 * Le bouton « … avec Google » (ARCHITECTURE.md §17). Firebase Auth n'est chargé
 * qu'ici, après l'affichage de la page : elle reste légère, et au moment du clic
 * la fenêtre de Google s'ouvre sans attendre, sans quoi le navigateur la bloquerait.
 */

interface Loaded {
  sdk: typeof import("firebase/auth");
  auth: Auth;
}

async function loadAuth(): Promise<Loaded> {
  const [sdk, { clientAuth }] = await Promise.all([import("firebase/auth"), import("@/lib/firebase/client-auth")]);
  const auth = clientAuth();
  // Rien n'est gardé dans le navigateur : c'est le cookie du serveur qui tient la session.
  await sdk.setPersistence(auth, sdk.inMemoryPersistence);
  return { sdk, auth };
}

// Partagé par tous les boutons de la page : la connexion et l'inscription en portent chacune un.
let loaded: Loaded | null = null;
let loading: Promise<Loaded> | null = null;

/** Télécharge Firebase Auth une seule fois ; un échec (réseau coupé) laisse réessayer plus tard. */
function prepare(): Promise<Loaded> {
  if (!loading) {
    loading = loadAuth();
    loading.then(
      (value) => {
        loaded = value;
      },
      () => {
        loading = null;
      },
    );
  }
  return loading;
}

/** La personne a fermé la fenêtre ou cliqué deux fois : rien à lui dire. */
const SILENT = new Set(["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"]);

const MESSAGES: Record<string, string> = {
  "auth/popup-blocked":
    "Votre navigateur a bloqué la fenêtre de Google. Autorisez les fenêtres pour ce site, puis réessayez.",
  "auth/account-exists-with-different-credential":
    "Un compte existe déjà avec cette adresse. Connectez-vous avec votre e-mail et votre mot de passe.",
  "auth/network-request-failed": "La connexion internet a coupé. Vérifiez-la, puis réessayez.",
  "auth/unauthorized-domain": "La connexion avec Google n'est pas encore ouverte sur cette adresse.",
  "auth/operation-not-allowed": "La connexion avec Google n'est pas encore ouverte sur cette adresse.",
  "auth/user-disabled": "Ce compte est désactivé. Écrivez-nous pour en savoir plus.",
};

function errorCode(error: unknown): string {
  return typeof error === "object" && error !== null ? String((error as { code?: unknown }).code ?? "") : "";
}

/** Le « G » de Google. Ses quatre couleurs sont imposées par la charte de Google : seule exception aux jetons. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-5">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** Un trait « ou », puis le bouton Google. Se place sous le formulaire de connexion ou d'inscription. */
export function GoogleSignIn({ label }: { label: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Après l'entrée en scène de la page (auth-motion.tsx, auth-switch.tsx), pour qu'elle reste fluide
  // même sur un petit téléphone ; plus tôt si la personne s'approche du bouton.
  useEffect(() => {
    const timer = window.setTimeout(() => void prepare().catch(() => {}), 1600);
    return () => window.clearTimeout(timer);
  }, []);

  function start() {
    setMessage(null);
    startTransition(async () => {
      let idToken: string;
      try {
        // Déjà chargé (le cas normal) : la fenêtre s'ouvre dans le geste même du clic.
        const { sdk, auth } = loaded ?? (await prepare());
        const provider = new sdk.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        const result = await sdk.signInWithPopup(auth, provider);
        idToken = await result.user.getIdToken();
        await sdk.signOut(auth);
      } catch (error) {
        const code = errorCode(error);
        if (!SILENT.has(code)) setMessage(MESSAGES[code] ?? "La connexion avec Google n'a pas abouti. Réessayez.");
        return;
      }
      // Le serveur vérifie le jeton, ouvre la session et emmène la personne plus loin.
      const state = await signInWithGoogle(idToken);
      if (state.message) setMessage(state.message);
    });
  }

  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-4 text-sm text-fg-muted">
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        ou
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
      </div>
      <Button
        variant="outline"
        size="lg"
        block
        loading={pending}
        onClick={start}
        onPointerEnter={() => void prepare().catch(() => {})}
        onFocus={() => void prepare().catch(() => {})}
      >
        <GoogleMark />
        {label}
      </Button>
      {message && (
        <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm font-medium text-danger-text">
          {message}
        </p>
      )}
    </div>
  );
}
