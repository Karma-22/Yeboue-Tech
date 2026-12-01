"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface ReelProps {
  /** Ce qui s'affiche sous les traits de progression : le nom de la catégorie. */
  label: React.ReactNode;
  /** Une image par article. Celle qui est à l'écran reçoit `data-active`. */
  slides: React.ReactNode[];
  /** Les habits du modèle : un trait de progression et son remplissage, les deux flèches. */
  classNames: { top: string; mark: string; done: string; arrow: string; previous: string; next: string };
}

/**
 * Une suite d'images en plein écran qu'on feuillette du pouce, avec en haut un
 * trait par image, comme dans une « story ». Sur ordinateur, deux flèches.
 */
export function Reel({ label, slides, classNames }: ReelProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const onScroll = () => {
    const element = scroller.current;
    if (element) setIndex(Math.round(element.scrollLeft / element.clientWidth));
  };
  const go = (step: number) => {
    const element = scroller.current;
    element?.scrollBy({ left: step * element.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="relative h-full">
      <div
        ref={scroller}
        onScroll={onScroll}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, position) => (
          <div
            key={position}
            data-active={position === index ? "" : undefined}
            className="relative h-full w-full shrink-0 snap-center overflow-hidden"
          >
            {slide}
          </div>
        ))}
      </div>

      <div className={cn("pointer-events-none absolute inset-x-0 top-0 z-10", classNames.top)}>
        {label}
        <div className="flex gap-1">
          {slides.map((_, position) => (
            <span key={position} className={cn(classNames.mark, position <= index && classNames.done)} />
          ))}
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label="Image précédente"
            className={cn("absolute z-10 hidden place-items-center disabled:invisible pointer-fine:grid", classNames.arrow, classNames.previous)}
          >
            <ChevronLeft aria-hidden="true" className="size-6" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={index >= slides.length - 1}
            aria-label="Image suivante"
            className={cn("absolute z-10 hidden place-items-center disabled:invisible pointer-fine:grid", classNames.arrow, classNames.next)}
          >
            <ChevronRight aria-hidden="true" className="size-6" />
          </button>
        </>
      )}
    </div>
  );
}
