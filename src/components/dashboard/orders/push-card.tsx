"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";

/*
 * Recevoir les commandes sur ce téléphone, même verrouillé (ARCHITECTURE.md §6.6).
 * Sur iPhone, Apple ne l'autorise qu'aux sites ajoutés à l'écran d'accueil.
 */

type Support = "unknown" | "ready" | "install" | "denied" | "none";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function readSupport(): Support {
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return apple && !standalone ? "install" : "none";
  }
  return Notification.permission === "denied" ? "denied" : "ready";
}

const storageKey = (establishmentId: string) => `notifications:${establishmentId}`;
function readEndpoint(establishmentId: string): string {
  try {
    return localStorage.getItem(storageKey(establishmentId)) ?? "";
  } catch {
    return "";
  }
}
function writeEndpoint(establishmentId: string, endpoint: string | null): void {
  try {
    if (endpoint) localStorage.setItem(storageKey(establishmentId), endpoint);
    else localStorage.removeItem(storageKey(establishmentId));
  } catch {
    // Stockage fermé : on ne saura pas, au prochain passage, que ce téléphone est déjà inscrit.
  }
  listeners.forEach((listener) => listener());
}

/** « Chrome sur Android » : pour reconnaître l'appareil. */
function deviceLabel(): string {
  const agent = navigator.userAgent;
  const browser = /SamsungBrowser/.test(agent) ? "Samsung Internet" : /Edg/.test(agent) ? "Edge" : /Firefox/.test(agent) ? "Firefox" : /Chrome/.test(agent) ? "Chrome" : "Safari";
  const system = /Android/.test(agent) ? "Android" : /iPhone|iPad/.test(agent) ? "iPhone" : /Windows/.test(agent) ? "Windows" : /Mac/.test(agent) ? "Mac" : "ordinateur";
  return `${browser} sur ${system}`;
}

const bytes = (base64url: string) => Uint8Array.from(atob(base64url.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
const text = (buffer: ArrayBuffer | null) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer ?? new ArrayBuffer(0))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

/** Certaines réponses du téléphone ne viennent jamais (service de notifications injoignable) : on n'attend pas sans fin. */
function within<T>(promise: Promise<T>, seconds: number): Promise<T> {
  return Promise.race([promise, new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error("trop long")), seconds * 1000))]);
}

const HELP: Partial<Record<Support, string>> = {
  install: "Sur iPhone : touchez le bouton Partager, puis « Sur l'écran d'accueil ». Ouvrez ensuite le site depuis cette icône, et revenez ici.",
  denied: "Vous avez refusé les notifications pour ce site. Autorisez-les dans les réglages du navigateur, puis rechargez la page.",
  none: "Ce navigateur ne sait pas recevoir de notifications. Essayez avec Chrome.",
};

interface PushCardProps {
  /** Ce que ce téléphone suit : un établissement, ou « admin ». Un téléphone peut suivre les deux. */
  scope: string;
  publicKey: string;
  /** Les actions du serveur qui l'inscrivent et le retirent. */
  add: (device: unknown) => Promise<{ ok: boolean; message?: string }>;
  remove: (endpoint: string) => Promise<unknown>;
  /** Ce que dit la carte, inscrite ou non. */
  texts?: { on: string; onHint: string; off: string; offHint: string };
}

const ORDER_TEXTS = {
  on: "Ce téléphone reçoit les commandes",
  onHint: "Même fermé, il sonnera à chaque nouvelle commande.",
  off: "Recevoir les commandes même téléphone verrouillé",
  offHint: "Gratuit. À faire une fois sur chaque téléphone de l'équipe.",
};

export function PushCard({ scope: establishmentId, publicKey, add, remove, texts = ORDER_TEXTS }: PushCardProps) {
  const support = useSyncExternalStore(subscribe, readSupport, (): Support => "unknown");
  const endpoint = useSyncExternalStore(subscribe, () => readEndpoint(establishmentId), () => "");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const active = endpoint !== "" && support === "ready";

  const enable = () =>
    start(async () => {
      setMessage(null);
      try {
        // La question n'est posée que si elle ne l'a pas déjà été. Pas de délai ici : la personne prend son temps pour répondre.
        if (Notification.permission !== "granted" && (await Notification.requestPermission()) !== "granted") {
          listeners.forEach((listener) => listener());
          return;
        }
        await within(navigator.serviceWorker.register("/sw.js"), 15);
        const registration = await within(navigator.serviceWorker.ready, 15);
        const manager = registration.pushManager;
        const subscription =
          (await within(manager.getSubscription(), 10)) ??
          (await within(manager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(publicKey) }), 30));
        const result = await add({
          endpoint: subscription.endpoint,
          p256dh: text(subscription.getKey("p256dh")),
          auth: text(subscription.getKey("auth")),
          label: deviceLabel(),
        });
        if (result.ok) writeEndpoint(establishmentId, subscription.endpoint);
        setMessage(result.ok ? "Un message d'essai vient de partir : vous devez le voir sur ce téléphone." : (result.message ?? "Cela n'a pas fonctionné."));
      } catch {
        setMessage("Le téléphone n'a pas pu s'inscrire. Vérifiez Internet, puis réessayez.");
      }
    });

  const disable = () =>
    start(async () => {
      setMessage(null);
      await remove(endpoint);
      writeEndpoint(establishmentId, null);
    });

  if (support === "unknown") return null;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-lg border border-line bg-surface-raised p-4">
      <BellRing aria-hidden="true" className="size-6 shrink-0" />
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-semibold">{active ? texts.on : texts.off}</p>
        <p role="status" className="text-sm text-fg-muted">
          {message ?? HELP[support] ?? (active ? texts.onHint : texts.offHint)}
        </p>
      </div>
      {support === "ready" && (
        <Button variant={active ? "outline" : "primary"} size="sm" loading={busy} onClick={active ? disable : enable}>
          {active ? "Ne plus recevoir" : "Activer sur ce téléphone"}
        </Button>
      )}
    </div>
  );
}
