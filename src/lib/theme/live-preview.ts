import { useEffect, useState } from "react";
import type { PageTheme } from "@/lib/theme/types";

/*
 * L'aperçu en direct de l'écran Apparence (ARCHITECTURE.md §10.1). L'écran
 * affiche /apercu dans un cadre et lui envoie les réglages à chaque geste : la
 * page change sans se recharger. Elle n'écoute que son propre site.
 */

const SETTINGS = "yeboue:apparence";
const READY = "yeboue:apercu-pret";

export interface LiveSettings {
  accent: string;
  theme: PageTheme | null;
}

/** Côté aperçu : les réglages reçus, ou `null` tant que rien n'est arrivé. */
export function useLivePreview(enabled: boolean): LiveSettings | null {
  const [settings, setSettings] = useState<LiveSettings | null>(null);

  useEffect(() => {
    if (!enabled || window.parent === window) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.type !== SETTINGS) return;
      setSettings({ accent: String(event.data.accent), theme: event.data.theme ?? null });
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: READY }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, [enabled]);

  return settings;
}

/** Côté écran Apparence : envoie les réglages au cadre. */
export function sendToPreview(frame: HTMLIFrameElement | null, settings: LiveSettings): void {
  frame?.contentWindow?.postMessage({ type: SETTINGS, ...settings }, window.location.origin);
}

/** Côté écran Apparence : l'aperçu vient de se charger, il attend les réglages. */
export function isPreviewReady(event: MessageEvent, frame: HTMLIFrameElement | null): boolean {
  return event.origin === window.location.origin && event.source === frame?.contentWindow && event.data?.type === READY;
}
