"use client";

import { useState } from "react";
import { Pipette } from "lucide-react";
import { Popover } from "radix-ui";
import { ACCENT_PRESETS } from "@/config/templates";
import { cn } from "@/lib/utils/cn";
import { hexToHsv, hsvToHex, readHex, type Hsv } from "@/lib/utils/hsv";

interface ColorPickerProps {
  /** Ce que la couleur règle : « Fond de la page ». */
  label: string;
  /** Une précision, sous le nom. */
  hint?: string;
  value: string;
  onChange: (hex: string) => void;
  /** Juste la pastille, sans le nom ni le code : pour les couleurs d'un dégradé. */
  compact?: boolean;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** La pipette du navigateur : prendre une couleur n'importe où à l'écran. Tous ne l'ont pas. */
type EyeDropperWindow = Window & { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } };

function Panel({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const [typed, setTyped] = useState(value);
  const [shown, setShown] = useState(value);
  // La couleur a changé ailleurs (palette, pipette) : le sélecteur suit.
  if (shown !== value) {
    setShown(value);
    setTyped(value);
    if (hsvToHex(hsv) !== value) setHsv(hexToHsv(value));
  }

  const apply = (next: Hsv) => {
    const hex = hsvToHex(next);
    // La teinte est gardée même quand la couleur devient grise ou noire : on peut y revenir.
    setHsv(next);
    setShown(hex);
    setTyped(hex);
    onChange(hex);
  };
  const point = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    apply({ ...hsv, s: clamp((event.clientX - box.left) / box.width), v: clamp(1 - (event.clientY - box.top) / box.height) });
  };
  const nudge = (event: React.KeyboardEvent) => {
    const step = event.shiftKey ? 0.1 : 0.02;
    const move: Record<string, Partial<Hsv>> = {
      ArrowLeft: { s: clamp(hsv.s - step) },
      ArrowRight: { s: clamp(hsv.s + step) },
      ArrowUp: { v: clamp(hsv.v + step) },
      ArrowDown: { v: clamp(hsv.v - step) },
    };
    if (!move[event.key]) return;
    event.preventDefault();
    apply({ ...hsv, ...move[event.key] });
  };
  const eyeDropper = typeof window === "undefined" ? undefined : (window as EyeDropperWindow).EyeDropper;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Vivacité et clarté"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={`Vivacité ${Math.round(hsv.s * 100)} %, clarté ${Math.round(hsv.v * 100)} %`}
        onKeyDown={nudge}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          point(event);
        }}
        onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && point(event)}
        className="relative h-40 cursor-crosshair touch-none rounded-md"
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))` }}
      >
        <span
          className="pointer-events-none absolute size-5 -translate-1/2 rounded-full border-3 border-white shadow-[0_0_0_1.5px_rgb(0_0_0/0.45)]"
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, backgroundColor: value }}
        />
      </div>

      <input
        type="range"
        min={0}
        max={359}
        value={Math.round(hsv.h)}
        onChange={(event) => apply({ ...hsv, h: Number(event.target.value) })}
        aria-label="Teinte"
        className="h-4 w-full cursor-pointer appearance-none rounded-full bg-[linear-gradient(to_right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)] [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-3 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-transparent [&::-moz-range-thumb]:shadow-[0_0_0_1.5px_rgb(0_0_0/0.45)] [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-3 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-[0_0_0_1.5px_rgb(0_0_0/0.45)]"
      />

      <div className="flex items-center gap-2">
        <span className="size-11 shrink-0 rounded-md ring-1 ring-line-strong" style={{ backgroundColor: value }} />
        <input
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            const hex = readHex(event.target.value);
            if (hex) {
              setHsv(hexToHsv(hex));
              setShown(hex);
              onChange(hex);
            }
          }}
          onBlur={() => setTyped(value)}
          maxLength={7}
          spellCheck={false}
          aria-label="Code de la couleur"
          className="h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-surface-raised px-3 font-mono text-base uppercase focus-visible:border-fg focus-visible:outline-hidden"
        />
        {eyeDropper && (
          <button
            type="button"
            onClick={() => void new eyeDropper().open().then(({ sRGBHex }) => onChange(sRGBHex.toUpperCase()), () => {})}
            aria-label="Prendre une couleur à l'écran"
            title="Prendre une couleur à l'écran"
            className="grid size-11 shrink-0 place-items-center rounded-md border border-line-strong hover:bg-fg/6"
          >
            <Pipette aria-hidden="true" className="size-5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ACCENT_PRESETS.map((preset) => (
          <button
            key={preset.value}
            type="button"
            onClick={() => onChange(preset.value)}
            aria-label={preset.name}
            title={preset.name}
            className="size-6 rounded-full ring-1 ring-fg/20 transition-transform hover:scale-115"
            style={{ backgroundColor: preset.value }}
          />
        ))}
      </div>
    </div>
  );
}

/** Une couleur qu'on ouvre pour la changer : carré de nuances, barre de teintes, code, pipette. */
export function ColorPicker({ label, hint, value, onChange, compact = false }: ColorPickerProps) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={compact ? `${label} : ${value}` : undefined}
          className={cn(
            "group transition-[border-color,background-color]",
            compact
              ? "size-11 rounded-full ring-2 ring-surface-raised ring-offset-1 ring-offset-line-strong transition-transform hover:scale-108"
              : "flex min-h-16 items-center gap-3.5 rounded-lg border border-line bg-surface-raised p-2.5 pr-4 text-left hover:border-line-strong data-[state=open]:border-fg",
          )}
          style={compact ? { backgroundColor: value } : undefined}
        >
          {!compact && (
            <>
              <span className="size-11 shrink-0 rounded-md ring-1 ring-fg/15" style={{ backgroundColor: value }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm leading-tight font-semibold">{label}</span>
                <span className="mt-0.5 block font-mono text-xs text-fg-muted">{value}</span>
              </span>
            </>
          )}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-[min(18rem,calc(100vw-1.5rem))] rounded-lg border border-line bg-surface-raised p-4 text-fg shadow-lg data-[state=open]:animate-overlay-in"
        >
          <p className="text-sm font-semibold">{label}</p>
          <p className="mb-3 text-xs text-fg-muted">{hint}</p>
          <Panel value={value} onChange={onChange} />
          <Popover.Arrow className="fill-surface-raised" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
