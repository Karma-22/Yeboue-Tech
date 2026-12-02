"use client";

import { useEffect } from "react";
import { Button } from "./button";

/** Ce que voit quelqu'un quand une page plante : des mots simples, et un bouton pour réessayer. L'erreur est signalée. */
export function ErrorScreen({ error, retry, english = false }: { error: Error & { digest?: string }; retry: () => void; english?: boolean }) {
  useEffect(() => {
    // Une erreur du serveur n'arrive ici qu'avec son numéro : elle est déjà notée là-bas.
    if (error.digest) return;
    const body = JSON.stringify({ message: error.message || "Erreur sans message", path: window.location.pathname });
    fetch("/api/erreur", { method: "POST", body, keepalive: true }).catch(() => undefined);
  }, [error]);

  return (
    <main className="grid min-h-dvh place-items-center bg-surface px-6 py-16 text-center text-fg">
      <div className="max-w-sm">
        <h1 className="type-display-3">{english ? "Something went wrong." : "Quelque chose n'a pas marché."}</h1>
        <p className="mt-4 text-fg-muted">
          {english ? "It's on our side, and we've been told. Try again." : "Cela vient de nous, et nous sommes prévenus. Réessayez."}
        </p>
        <Button size="lg" className="mt-8" onClick={retry}>
          {english ? "Try again" : "Réessayer"}
        </Button>
        {error.digest && <p className="mt-6 text-xs text-fg-subtle tabular-nums">{error.digest}</p>}
      </div>
    </main>
  );
}
