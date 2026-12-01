"use client";

import { Info, Plus, RotateCcw, X } from "lucide-react";
import { PALETTES, type Palette } from "@/config/palettes";
import { TEMPLATES, type TemplateId } from "@/config/templates";
import { computeTheme, themeColors, type ThemeNotice } from "@/lib/theme/style";
import { EMPTY_THEME, type Gradient, type GradientPart, type PageTheme, type ThemeColors } from "@/lib/theme/types";
import { cn } from "@/lib/utils/cn";
import { mix } from "@/lib/utils/color";
import { ColorPicker } from "./color-picker";

interface ColorsPanelProps {
  template: TemplateId;
  accent: string;
  theme: PageTheme;
  onAccent: (hex: string) => void;
  onTheme: (theme: PageTheme) => void;
}

const FIELDS: { key: keyof ThemeColors; label: string; hint: string }[] = [
  { key: "banner", label: "Bandeau", hint: "Le haut et le bas de la page" },
  { key: "second", label: "Seconde couleur", hint: "Les détails, les lueurs" },
  { key: "page", label: "Fond de la page", hint: "Derrière tout le reste" },
  { key: "card", label: "Cartes", hint: "Plats, listes, panier" },
  { key: "text", label: "Texte", hint: "Titres et descriptions" },
];

const PARTS: { part: GradientPart; label: string; hint: string }[] = [
  { part: "page", label: "Le fond", hint: "Toute la page" },
  { part: "banner", label: "Le bandeau", hint: "Le haut et le bas de la page" },
  { part: "button", label: "Les boutons", hint: "Ajouter, commander" },
];

const DIRECTIONS = [
  { angle: 0, label: "Vers le haut" },
  { angle: 45, label: "Vers le haut, à droite" },
  { angle: 90, label: "Vers la droite" },
  { angle: 135, label: "Vers le bas, à droite" },
  { angle: 180, label: "Vers le bas" },
  { angle: 225, label: "Vers le bas, à gauche" },
  { angle: 270, label: "Vers la gauche" },
  { angle: 315, label: "Vers le haut, à gauche" },
];

const NOTICES: Record<ThemeNotice, string> = {
  "text-page": "Le texte se lisait mal sur le fond : sa nuance a été ajustée.",
  "text-card": "Le texte se lisait mal sur les cartes : sa nuance y a été ajustée.",
  "gradient-page": "Le dégradé du fond allait du très clair au très foncé : il a été adouci pour que le texte se lise.",
  "gradient-banner": "Le dégradé du bandeau a été adouci pour que le texte se lise.",
  "gradient-button": "Le dégradé des boutons a été adouci pour que le texte se lise.",
};

const paint = (gradient: Gradient | null | undefined, plain: string) =>
  gradient ? `linear-gradient(${gradient.angle}deg, ${gradient.colors.join(", ")})` : plain;

/** Une palette, dessinée comme une petite page. */
function PaletteTile({ palette, selected, onPick }: { palette: Pick<Palette, "name" | "accent" | "colors" | "gradients">; selected: boolean; onPick: () => void }) {
  const { accent, colors, gradients } = palette;
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={selected}
      className={cn("group rounded-lg border p-1.5 text-left transition-[border-color,box-shadow]", selected ? "border-fg shadow-[0_0_0_1px_var(--fg)]" : "border-line hover:border-line-strong")}
    >
      <span className="block overflow-hidden rounded-md" style={{ background: paint(gradients?.page, colors.page) }}>
        <span className="flex h-9 items-end px-2 pb-1.5" style={{ background: paint(gradients?.banner, colors.banner) }}>
          <span className="h-1.5 w-9 rounded-full bg-white/90" />
        </span>
        <span className="block p-2">
          <span className="flex items-center gap-1.5 rounded-sm p-1.5" style={{ background: colors.card }}>
            <span className="grid flex-1 gap-1">
              <span className="h-1.5 w-4/5 rounded-full" style={{ background: colors.text }} />
              <span className="h-1 w-1/2 rounded-full" style={{ background: accent }} />
            </span>
            <span className="size-4 rounded-full transition-transform group-hover:scale-115" style={{ background: paint(gradients?.button, accent) }} />
          </span>
          <span className="mt-1.5 flex gap-1">
            <span className="h-1.5 w-6 rounded-full" style={{ background: colors.second }} />
            <span className="h-1.5 w-3 rounded-full" style={{ background: accent }} />
          </span>
        </span>
      </span>
      <span className="block truncate px-1 pt-1.5 text-xs font-semibold">{palette.name}</span>
    </button>
  );
}

function GradientRow({ label, hint, value, onChange, start }: { label: string; hint: string; value: Gradient | null; onChange: (gradient: Gradient | null) => void; start: Gradient }) {
  return (
    <div className="rounded-lg border border-line bg-surface-raised p-3.5">
      <label className="flex cursor-pointer items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{label}</span>
          <span className="block text-xs text-fg-muted">{hint}</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={value !== null}
          onChange={(event) => onChange(event.target.checked ? start : null)}
          className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-line-strong transition-colors before:absolute before:top-1 before:left-1 before:size-5 before:rounded-full before:bg-white before:shadow-sm before:transition-transform checked:bg-fg checked:before:translate-x-5"
          aria-label={`Dégradé : ${label.toLowerCase()}`}
        />
      </label>

      {value && (
        <div className="mt-3.5 grid gap-3.5">
          <div className="h-14 rounded-md ring-1 ring-fg/10" style={{ background: paint(value, "") }} />
          <div className="flex items-center gap-2.5">
            {value.colors.map((color, index) => (
              <span key={index} className="relative">
                <ColorPicker
                  compact
                  label={`${label}, couleur ${index + 1}`}
                  value={color}
                  onChange={(hex) => onChange({ ...value, colors: value.colors.map((entry, at) => (at === index ? hex : entry)) })}
                />
                {value.colors.length > 2 && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...value, colors: value.colors.filter((_, at) => at !== index) })}
                    aria-label={`Retirer la couleur ${index + 1}`}
                    className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-fg text-surface"
                  >
                    <X aria-hidden="true" className="size-3" strokeWidth={3} />
                  </button>
                )}
              </span>
            ))}
            {value.colors.length < 3 && (
              <button
                type="button"
                onClick={() => onChange({ ...value, colors: [value.colors[0], mix(value.colors[0], value.colors[1], 0.5), value.colors[1]] })}
                aria-label="Ajouter une troisième couleur"
                title="Ajouter une troisième couleur"
                className="grid size-11 place-items-center rounded-full border-2 border-dashed border-line-strong text-fg-muted hover:text-fg"
              >
                <Plus aria-hidden="true" className="size-5" />
              </button>
            )}
          </div>
          <div role="group" aria-label={`Direction du dégradé : ${label.toLowerCase()}`} className="grid grid-cols-8 gap-1">
            {DIRECTIONS.map(({ angle, label: direction }) => (
              <button
                key={angle}
                type="button"
                onClick={() => onChange({ ...value, angle })}
                aria-label={direction}
                aria-pressed={value.angle === angle}
                title={direction}
                className={cn("grid aspect-square place-items-center rounded-md text-lg leading-none", value.angle === angle ? "bg-fg text-surface" : "bg-fg/6 hover:bg-fg/12")}
              >
                <span aria-hidden="true" style={{ rotate: `${angle}deg` }}>
                  ↑
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Les couleurs : palettes toutes prêtes, couleurs libres, dégradés. Le garde-fou dit ce qu'il a ajusté. */
export function ColorsPanel({ template, accent, theme, onAccent, onTheme }: ColorsPanelProps) {
  const palette = TEMPLATES[template].palette;
  if (!palette) {
    return (
      <div className="grid gap-4">
        <div className="max-w-sm">
          <ColorPicker label="Couleur principale" hint="Boutons, prix, QR Code" value={accent} onChange={onAccent} />
        </div>
        <p className="flex gap-2.5 rounded-md bg-surface-sunken px-4 py-3 text-sm">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          Le fond, les cartes, les dégradés et les polices de ce modèle ne se changent pas encore : ils arrivent bientôt.
        </p>
      </div>
    );
  }

  const colors = themeColors(template, accent, theme)!;
  const { notices } = computeTheme(template, accent, theme);
  const setColor = (key: keyof ThemeColors, hex: string) => onTheme({ ...theme, colors: { ...colors, [key]: hex } });
  const setGradient = (part: GradientPart, gradient: Gradient | null) => onTheme({ ...theme, gradients: { ...theme.gradients, [part]: gradient } });
  const pick = (choice: Palette) => {
    onAccent(choice.accent);
    onTheme({ ...theme, colors: choice.colors, gradients: { ...EMPTY_THEME.gradients, ...choice.gradients } });
  };
  const isPicked = (choice: Palette) =>
    accent === choice.accent &&
    JSON.stringify(theme.colors) === JSON.stringify(choice.colors) &&
    JSON.stringify(theme.gradients) === JSON.stringify({ ...EMPTY_THEME.gradients, ...choice.gradients });
  const starts: Record<GradientPart, Gradient> = {
    page: { colors: [colors.page, mix(colors.page, colors.second, 0.72)], angle: 180 },
    banner: { colors: [colors.banner, mix(colors.banner, accent, 0.45)], angle: 160 },
    button: { colors: [accent, mix(accent, colors.second, 0.6)], angle: 90 },
  };
  const custom = theme.colors !== null || Object.values(theme.gradients).some((gradient) => gradient !== null);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-9">
      <section>
        <h3 className="font-semibold">Palettes toutes prêtes</h3>
        <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(6.4rem,1fr))] gap-2.5">
          <PaletteTile
            palette={{ name: "Celle du modèle", accent, colors: palette(accent), gradients: TEMPLATES[template].gradients?.(accent) }}
            selected={!custom}
            onPick={() => onTheme({ ...theme, colors: null, gradients: EMPTY_THEME.gradients })}
          />
          {PALETTES.filter((choice) => !choice.gradients).map((choice) => (
            <PaletteTile key={choice.id} palette={choice} selected={isPicked(choice)} onPick={() => pick(choice)} />
          ))}
        </div>
        <h4 className="mt-5 text-sm font-semibold text-fg-muted">Avec un dégradé</h4>
        <div className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(6.4rem,1fr))] gap-2.5">
          {PALETTES.filter((choice) => choice.gradients).map((choice) => (
            <PaletteTile key={choice.id} palette={choice} selected={isPicked(choice)} onPick={() => pick(choice)} />
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-semibold">Vos couleurs</h3>
          {custom && (
            <button
              type="button"
              onClick={() => onTheme({ ...theme, colors: null, gradients: EMPTY_THEME.gradients })}
              className="flex h-9 items-center gap-2 rounded-full px-3 text-sm font-semibold text-fg-muted hover:bg-fg/6 hover:text-fg"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              Revenir à celles du modèle
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-fg-muted">Touchez une couleur pour la changer, ou tapez son code : #FFFFFF, F2622E, FFF…</p>
        <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,13.5rem),1fr))] gap-2.5">
          <ColorPicker label="Couleur principale" hint="Boutons, prix, QR Code" value={accent} onChange={onAccent} />
          {FIELDS.map(({ key, label, hint }) => (
            <ColorPicker key={key} label={label} hint={hint} value={colors[key]} onChange={(hex) => setColor(key, hex)} />
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-semibold">Dégradés</h3>
        <p className="mt-1 text-sm text-fg-muted">Deux ou trois couleurs qui se fondent, dans la direction que vous voulez.</p>
        <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] items-start gap-2.5">
          {PARTS.map(({ part, label, hint }) => (
            <GradientRow key={part} label={label} hint={hint} value={theme.gradients[part]} start={starts[part]} onChange={(gradient) => setGradient(part, gradient)} />
          ))}
        </div>
      </section>

      {notices.length > 0 && (
        <ul role="status" className="grid gap-2 rounded-md bg-warning-soft px-4 py-3 text-sm">
          {notices.map((notice) => (
            <li key={notice} className="flex gap-2.5">
              <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {NOTICES[notice]}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
