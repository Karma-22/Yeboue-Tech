"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const FORGOTTEN_MS = 10 * 60 * 1000;

/**
 * Rafraîchit la page toutes les `seconds` secondes, tant qu'elle est visible et que
 * quelqu'un s'en sert : un écran oublié toute la nuit n'épuise pas le quota de la base.
 */
export function LiveRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    let used = Date.now();
    const touch = () => {
      used = Date.now();
    };
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - used < FORGOTTEN_MS) router.refresh();
    }, seconds * 1000);
    const events = ["pointerdown", "pointermove", "keydown", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, touch, { passive: true }));
    return () => {
      window.clearInterval(timer);
      events.forEach((name) => window.removeEventListener(name, touch));
    };
  }, [router, seconds]);
  return null;
}
