"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** La taille d'un téléphone courant : la page se dessine à cette largeur-là, puis se réduit pour tenir dans le cadre. */
const WIDTH = 390;
const HEIGHT = 800;

/** Une page du site dans un cadre de téléphone. Quand `stamp` change, elle se recharge. */
export function PhoneFrame({ src, stamp, title }: { src: string; stamp: string; title: string }) {
  const [reloads, setReloads] = useState(0);
  const [scale, setScale] = useState(0.7);
  const screen = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!screen.current) return;
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / WIDTH));
    observer.observe(screen.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="grid justify-items-center gap-3">
      <div className="w-full max-w-80 rounded-[2.25rem] border-[10px] border-ink bg-ink">
        <div ref={screen} className="relative overflow-hidden rounded-[1.6rem] bg-white" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}>
          <iframe
            key={`${src}|${stamp}|${reloads}`}
            src={src}
            title={title}
            loading="lazy"
            style={{ width: WIDTH, height: HEIGHT, transform: `scale(${scale})` }}
            className="absolute top-0 left-0 origin-top-left"
          />
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={() => setReloads((count) => count + 1)}>
        <RotateCw aria-hidden="true" className="size-4" />
        Recharger
      </Button>
    </div>
  );
}
