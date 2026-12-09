"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/*
 * La sonnerie de l'écran des commandes (ARCHITECTURE.md §6.6). Elle insiste
 * jusqu'à ce que quelqu'un réponde.
 *
 * Elle est dessinée une fois (aucun fichier son à télécharger), puis jouée en
 * boucle par la carte son. Une minuterie ne suffirait pas : quand l'onglet est
 * caché, le navigateur finit par ne plus en réveiller qu'une par minute.
 */

const MUTED_KEY = "sonnerie";

interface Ring {
  notes: number[];
  /** La durée d'un tour : les notes, puis le silence. */
  seconds: number;
}
const ORDER: Ring = { notes: [880, 1174.66, 880, 1174.66, 1567.98], seconds: 5 };
const ALARM: Ring = { notes: [440, 330, 440, 330], seconds: 15 };

const STEP = 0.17;
const NOTE = 0.34;

/** Dessine un tour de sonnerie. Une onde « triangle » porte mieux qu'une onde pure dans une salle bruyante. */
function draw(context: AudioContext, { notes, seconds }: Ring): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.floor(rate * seconds), rate);
  const track = buffer.getChannelData(0);
  notes.forEach((frequency, index) => {
    const from = Math.floor(index * STEP * rate);
    for (let at = 0; at < NOTE * rate; at += 1) {
      const time = at / rate;
      const phase = (frequency * time) % 1;
      const loudness = 0.7 * Math.min(1, time / 0.015) * Math.exp(-time * 9);
      track[from + at] += (4 * Math.abs(phase - 0.5) - 1) * loudness;
    }
  });
  return buffer;
}

/** Joue une sonnerie, en boucle ou une fois. Rend de quoi l'arrêter. */
function play(context: AudioContext, ring: Ring, loop: boolean): () => void {
  const source = context.createBufferSource();
  source.buffer = draw(context, ring);
  source.loop = loop;
  source.connect(context.destination);
  source.start();
  return () => {
    source.stop();
    source.disconnect();
  };
}

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === "coupee";
  } catch {
    return false;
  }
}

interface RingerOptions {
  /** Le nombre de commandes sans réponse : la sonnerie insiste tant qu'il y en a. */
  waiting: number;
  /** Ce qui mérite une seule note quand il augmente : un plat prêt pour le serveur. */
  chime?: number;
  /** Le nombre qu'annonce l'onglet. */
  count?: number;
  /** L'écran est coupé d'Internet. */
  alarm: boolean;
  /** Ce qu'annonce l'onglet. */
  heading: string;
}

export function useRinger({ waiting, chime = 0, count = waiting, alarm, heading }: RingerOptions) {
  const audio = useRef<AudioContext | null>(null);
  /** Le navigateur accepte de faire du bruit : il faut pour cela un premier geste sur la page. */
  const [ready, setReady] = useState(false);
  const muted = useSyncExternalStore(subscribe, readMuted, () => false);

  const unlock = useCallback(async () => {
    try {
      audio.current ??= new AudioContext();
      if (audio.current.state !== "running") await audio.current.resume();
      setReady(audio.current.state === "running");
    } catch {
      setReady(false);
    }
  }, []);

  const setMuted = (next: boolean) => {
    try {
      if (next) localStorage.setItem(MUTED_KEY, "coupee");
      else localStorage.removeItem(MUTED_KEY);
    } catch {
      // Stockage fermé : le choix ne dure que le temps de la page.
    }
    listeners.forEach((listener) => listener());
    if (!next && audio.current) play(audio.current, ORDER, false);
  };

  // Le premier toucher, n'importe où sur la page, suffit à autoriser le son. On attend le clic, et non le
  // doigt posé : le bandeau qui le demande disparaît alors après que le bouton touché a reçu son clic. Avant,
  // la page remontait sous le doigt, et le premier bouton touché sur Android ne répondait pas. Sur téléphone,
  // le navigateur n'autorise d'ailleurs le son qu'une fois le doigt levé.
  useEffect(() => {
    if (ready) return;
    const wake = () => void unlock();
    window.addEventListener("click", wake, true);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("click", wake, true);
      window.removeEventListener("keydown", wake);
    };
  }, [ready, unlock]);

  // Elle sonne tout de suite, puis toutes les cinq secondes, tant qu'une commande attend.
  // Une commande de plus relance la boucle : on l'entend arriver.
  useEffect(() => {
    if (!ready || muted || waiting === 0 || !audio.current) return;
    navigator.vibrate?.([200, 100, 200]);
    return play(audio.current, ORDER, true);
  }, [ready, muted, waiting]);

  useEffect(() => {
    if (!ready || muted || !alarm || !audio.current) return;
    return play(audio.current, ALARM, true);
  }, [ready, muted, alarm]);

  // Une note, une seule, quand il y a quelque chose de plus : on l'entend sans qu'elle insiste.
  const heard = useRef(chime);
  useEffect(() => {
    const before = heard.current;
    heard.current = chime;
    if (chime <= before || !ready || muted || !audio.current) return;
    navigator.vibrate?.([200, 100, 200]);
    play(audio.current, ORDER, false);
  }, [chime, ready, muted]);

  // L'onglet annonce les commandes, pour qui travaille dans un autre. Réécrit chaque seconde : le site
  // pose lui-même son titre après coup, et il effacerait le nôtre.
  useEffect(() => {
    if (count === 0 && !alarm) return;
    const before = document.title;
    const announce = alarm ? "Connexion perdue" : `(${count}) ${heading}`;
    const write = () => {
      if (document.title !== announce) document.title = announce;
    };
    write();
    const timer = window.setInterval(write, 1_000);
    return () => {
      window.clearInterval(timer);
      document.title = before;
    };
  }, [count, alarm, heading]);

  // L'écran reste allumé pendant le service. Le téléphone le rend dès qu'on quitte la page.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let over = false;
    const hold = async () => {
      if (document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (over) void lock.release();
      } catch {
        // Batterie faible, ou réglage du téléphone : l'écran suivra ses habitudes.
      }
    };
    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, []);

  return { ready, muted, unlock, setMuted };
}
