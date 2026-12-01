"use client";

import { useState } from "react";
import { Check, Info } from "lucide-react";
import { FONT_GROUPS, FONT_IDS, FONTS, SPECIMEN_TEXT, specimenFile, type FontGroup, type FontId } from "@/config/fonts";
import { TEMPLATES, type TemplateId } from "@/config/templates";
import type { PageTheme } from "@/lib/theme/types";
import { cn } from "@/lib/utils/cn";

/** Le nom de l'extrait d'une police : jamais celui de la police entière, qui n'est chargée que sur la page du client. */
const specimen = (id: FontId) => `yt-extrait-${id}`;
const specimenCss = (id: FontId) =>
  `@font-face{font-family:"${specimen(id)}";src:url("/fonts/${specimenFile(id)}") format("woff2");font-weight:100 900;font-display:swap;size-adjust:${
    ("sizeAdjust" in FONTS[id].files[0] && FONTS[id].files[0].sizeAdjust) || "100%"
  }}`;

interface FontListProps {
  title: string;
  hint: string;
  ids: FontId[];
  value: FontId | null;
  onChange: (id: FontId | null) => void;
}

function FontList({ title, hint, ids, value, onChange }: FontListProps) {
  const groups = FONT_GROUPS.filter((group) => ids.some((id) => FONTS[id].group === group.id));
  const [group, setGroup] = useState<FontGroup>(value ? FONTS[value].group : groups[0].id);
  const shown = ids.filter((id) => FONTS[id].group === group);

  return (
    <section>
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-fg-muted">{hint}</p>
      <div role="group" aria-label={`Styles : ${title.toLowerCase()}`} className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 py-1 [scrollbar-width:none] lg:flex-wrap [&::-webkit-scrollbar]:hidden">
        {groups.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setGroup(entry.id)}
            aria-pressed={group === entry.id}
            className={cn("h-10 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors", group === entry.id ? "bg-fg text-surface" : "bg-fg/6 text-fg-muted hover:text-fg")}
          >
            {entry.name}
          </button>
        ))}
      </div>
      {/* Seuls les extraits du style affiché sont téléchargés : quelques Ko chacun. */}
      <style dangerouslySetInnerHTML={{ __html: shown.map(specimenCss).join("") }} />
      <div className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(min(100%,14.5rem),1fr))] gap-2">
        {[null, ...shown].map((id) => {
          const selected = value === id;
          return (
            <button
              key={id ?? "modele"}
              type="button"
              onClick={() => onChange(id)}
              aria-pressed={selected}
              className={cn(
                "flex min-h-17 items-center gap-3 rounded-lg border px-4 py-2.5 text-left transition-[border-color,box-shadow]",
                selected ? "border-fg bg-surface-raised shadow-[0_0_0_1px_var(--fg)]" : "border-line bg-surface-raised hover:border-line-strong",
              )}
            >
              <span className="min-w-0 flex-1">
                {id ? (
                  <>
                    <span className="block truncate text-lg leading-snug" style={{ fontFamily: `"${specimen(id)}", ${FONTS[id].fallback}`, fontSynthesis: "none" }}>
                      {SPECIMEN_TEXT}
                    </span>
                    <span className="block text-xs text-fg-muted">{FONTS[id].name}</span>
                  </>
                ) : (
                  <>
                    <span className="block font-semibold">Celle du modèle</span>
                    <span className="block text-xs text-fg-muted">Rien à télécharger en plus</span>
                  </>
                )}
              </span>
              {selected && <Check aria-hidden="true" strokeWidth={3} className="size-4 shrink-0" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface FontsPanelProps {
  template: TemplateId;
  theme: PageTheme;
  onTheme: (theme: PageTheme) => void;
}

/** Les polices de la page : une pour les titres, une pour les textes. */
export function FontsPanel({ template, theme, onTheme }: FontsPanelProps) {
  if (!TEMPLATES[template].palette) {
    return (
      <p className="flex gap-2.5 rounded-md bg-surface-sunken px-4 py-3 text-sm">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Les polices de ce modèle ne se changent pas encore : elles arrivent bientôt.
      </p>
    );
  }
  const set = (part: "title" | "text") => (id: FontId | null) => onTheme({ ...theme, fonts: { ...theme.fonts, [part]: id } });
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-9">
      <FontList title="Les titres" hint="Le nom du lieu, les catégories, les plats et les prix." ids={[...FONT_IDS]} value={theme.fonts.title} onChange={set("title")} />
      <FontList
        title="Les textes"
        hint="Les descriptions, les boutons et le panier. Seules les polices qui se lisent bien en petit sont proposées."
        ids={FONT_IDS.filter((id) => FONTS[id].text)}
        value={theme.fonts.text}
        onChange={set("text")}
      />
    </div>
  );
}
