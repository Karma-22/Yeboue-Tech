"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Check, Eye, Image as ImageIcon, LayoutTemplate, Palette, Type } from "lucide-react";
import { motion } from "motion/react";
import { saveAppearance, setPageImage } from "@/app/app/[estId]/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { FormNotice } from "@/components/ui/form-notice";
import { Spinner } from "@/components/ui/spinner";
import {
  TEMPLATE_FAMILIES,
  TEMPLATE_IDS,
  TEMPLATES,
  type TemplateFamily,
  type TemplateId,
} from "@/config/templates";
import type { EstablishmentType } from "@/lib/db/types";
import type { UploadedPhoto } from "@/lib/images/resize";
import { isPreviewReady, sendToPreview } from "@/lib/theme/live-preview";
import { EMPTY_THEME, encodeTheme, isEmptyTheme, type PageTheme } from "@/lib/theme/types";
import { cn } from "@/lib/utils/cn";
import { isHexColor } from "@/lib/utils/color";
import type { FormState } from "@/lib/validation/forms";
import { ColorsPanel } from "./appearance/colors-panel";
import { FontsPanel } from "./appearance/fonts-panel";
import { PhotoInput } from "./photo-input";

interface AppearanceEditorProps {
  establishmentId: string;
  type: EstablishmentType;
  template: TemplateId;
  accentColor: string;
  theme: PageTheme | null;
  logoUrl: string | null;
  coverUrl: string | null;
  /** Le texte du bouton : « Enregistrer », ou « Continuer » dans la création guidée. */
  submitLabel: string;
  /** Les modèles que l'administration ne propose plus. Celui que la page utilise déjà reste toujours proposé. */
  hiddenTemplates?: readonly TemplateId[];
  /** Ce qui suit un enregistrement réussi : dans la création guidée, l'écran suivant. */
  after?: () => Promise<void>;
}

const asPhoto = (url: string | null): UploadedPhoto | null => (url ? { thumb: url, large: url } : null);

/** Les familles qui ont déjà des modèles, précédées de « Tous » : de quoi s'y retrouver parmi des dizaines de mises en page. */
const FAMILIES: { id: TemplateFamily | "all"; name: string; ids: readonly TemplateId[] }[] = [
  { id: "all", name: "Tous", ids: TEMPLATE_IDS },
  ...TEMPLATE_FAMILIES.map((family) => ({ ...family, ids: TEMPLATE_IDS.filter((id) => TEMPLATES[id].family === family.id) })).filter(
    (family) => family.ids.length > 0,
  ),
];

const TABS = [
  { id: "modele", name: "Modèle", icon: LayoutTemplate },
  { id: "couleurs", name: "Couleurs", icon: Palette },
  { id: "polices", name: "Polices", icon: Type },
  { id: "images", name: "Images", icon: ImageIcon },
] as const;
type Tab = (typeof TABS)[number]["id"];

/**
 * L'apparence de la page : modèle, couleurs, polices, logo et couverture, avec
 * l'aperçu sur un téléphone. L'aperçu ne se recharge que si le modèle change :
 * pour le reste, il suit chaque geste.
 */
export function AppearanceEditor(props: AppearanceEditorProps) {
  const { establishmentId, type, submitLabel, after, hiddenTemplates = [] } = props;
  const [template, setTemplate] = useState(props.template);
  const [family, setFamily] = useState<TemplateFamily | "all">("all");
  const offered = (id: TemplateId) => id === props.template || !hiddenTemplates.includes(id);
  const families = FAMILIES.filter((entry) => entry.ids.some(offered));
  const shown = (FAMILIES.find((entry) => entry.id === family)?.ids ?? TEMPLATE_IDS).filter(offered);
  const [colour, setColour] = useState(props.accentColor.toUpperCase());
  const [theme, setTheme] = useState<PageTheme>(props.theme ?? EMPTY_THEME);
  const [tab, setTab] = useState<Tab>("modele");
  const [fullPreview, setFullPreview] = useState(false);
  const [logo, setLogo] = useState(asPhoto(props.logoUrl));
  const [cover, setCover] = useState(asPhoto(props.coverUrl));
  const [imageError, setImageError] = useState<string | null>(null);
  const [, startImage] = useTransition();

  const previewOf = (id: TemplateId, options: { framed: boolean }) => {
    const search = new URLSearchParams({ ...(options.framed ? { cadre: "1" } : {}), type, couleur: colour.slice(1) });
    if (!isEmptyTheme(theme)) search.set("theme", encodeTheme(theme));
    return `/apercu/${id}?${search}`;
  };
  // L'adresse de l'aperçu n'est fabriquée qu'au changement de modèle ; ensuite, les réglages lui sont envoyés en direct.
  const [preview, setPreview] = useState(() => previewOf(template, { framed: true }));
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const send = () => sendToPreview(frame.current, { accent: colour, theme });
    send();
    const onMessage = (event: MessageEvent) => isPreviewReady(event, frame.current) && send();
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [colour, theme, preview]);

  const pickTemplate = (id: TemplateId) => {
    setTemplate(id);
    setPreview(previewOf(id, { framed: true }));
  };
  const pickColour = (hex: string) => {
    if (isHexColor(hex)) setColour(hex.toUpperCase());
  };

  // Ce qui est à l'écran, et ce qui est enregistré : « enregistrée » ne reste pas affiché quand on change autre chose.
  const shownSettings = [template, colour, isEmptyTheme(theme) ? "" : JSON.stringify(theme)].join("|");
  const [savedSettings, setSavedSettings] = useState(shownSettings);
  const unsaved = shownSettings !== savedSettings;

  const [state, action, pending] = useActionState(async (previous: FormState, formData: FormData) => {
    const result = await saveAppearance(establishmentId, previous, formData);
    if (result.ok) setSavedSettings(["template", "accentColor", "theme"].map((name) => String(formData.get(name) ?? "")).join("|"));
    if (result.ok && after) await after();
    return result;
  }, {});

  const saveImage = (kind: "logo" | "cover", photo: UploadedPhoto | null) => {
    (kind === "logo" ? setLogo : setCover)(photo);
    startImage(async () => {
      const result = await setPageImage(establishmentId, kind, photo?.large ?? null);
      setImageError(result.ok ? null : (result.message ?? "L'image n'a pas pu être enregistrée."));
    });
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <form action={action} className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-8">
        <input type="hidden" name="template" value={template} />
        <input type="hidden" name="accentColor" value={colour} />
        <input type="hidden" name="theme" value={isEmptyTheme(theme) ? "" : JSON.stringify(theme)} />

        <div role="tablist" aria-label="Apparence" className="flex gap-1 rounded-full bg-surface-sunken p-1">
          {TABS.map(({ id, name, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`onglet-${id}`}
              aria-selected={tab === id}
              aria-controls={`panneau-${id}`}
              onClick={() => setTab(id)}
              className={cn(
                "relative flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-2 text-sm font-semibold transition-colors",
                tab === id ? "text-surface" : "text-fg-muted hover:text-fg",
              )}
            >
              {tab === id && (
                <motion.span layoutId="onglet-apparence" className="absolute inset-0 rounded-full bg-fg" transition={{ type: "spring", stiffness: 420, damping: 36 }} />
              )}
              <Icon aria-hidden="true" className="relative hidden size-4 shrink-0 sm:block" />
              <span className="relative truncate">{name}</span>
            </button>
          ))}
        </div>

        <fieldset id="panneau-modele" role="tabpanel" aria-labelledby="onglet-modele" className="min-w-0" hidden={tab !== "modele"}>
          <legend className="font-display text-lg font-bold">Le modèle</legend>
          <p className="mt-1 text-sm text-fg-muted">
            {TEMPLATE_IDS.length} mises en page, rangées par famille. Vous pourrez en changer quand vous voudrez : votre carte
            suit.
          </p>
          <div
            role="group"
            aria-label="Familles de modèles"
            className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {families.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setFamily(entry.id)}
                aria-pressed={family === entry.id}
                className={cn(
                  "flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                  family === entry.id ? "border-fg bg-fg text-surface" : "border-line-strong text-fg-muted hover:text-fg",
                )}
              >
                {entry.name}
                <span className="text-xs tabular-nums opacity-70">{entry.ids.length}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {shown.map((id) => {
              const selected = id === template;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => pickTemplate(id)}
                  aria-pressed={selected}
                  title={TEMPLATES[id].description}
                  className="group relative flex flex-col rounded-lg p-1.5 text-left"
                >
                  {selected && (
                    <motion.span
                      layoutId="template-ring"
                      className="absolute inset-0 rounded-lg border-2 border-fg bg-fg/5"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative block aspect-[9/14] overflow-hidden rounded-md border border-line bg-surface-sunken">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/modeles/${id}.webp`}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover object-top transition-transform duration-500 ease-emphasized group-hover:scale-[1.03]"
                    />
                    {selected && (
                      <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-fg text-surface">
                        <Check aria-hidden="true" strokeWidth={3} className="size-3.5" />
                      </span>
                    )}
                  </span>
                  <span className="relative mt-2 block px-1 pb-1 text-sm font-semibold">{TEMPLATES[id].name}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-4 rounded-md bg-surface-sunken px-4 py-3 text-sm">
            <strong>{TEMPLATES[template].name}.</strong> {TEMPLATES[template].description}{" "}
            <span className="text-fg-muted">Pensé pour : {TEMPLATES[template].suits.toLowerCase()}.</span>{" "}
            <a
              href={previewOf(template, { framed: false })}
              target="_blank"
              rel="noopener"
              className="font-semibold whitespace-nowrap underline underline-offset-4"
            >
              Le voir en grand
            </a>
          </p>
        </fieldset>

        <div id="panneau-couleurs" role="tabpanel" aria-labelledby="onglet-couleurs" hidden={tab !== "couleurs"}>
          <ColorsPanel template={template} accent={colour} theme={theme} onAccent={pickColour} onTheme={setTheme} />
          {(state.errors?.accentColor || state.errors?.theme) && (
            <p className="mt-2 text-sm font-medium text-danger-text">{state.errors.accentColor ?? state.errors.theme}</p>
          )}
        </div>

        <div id="panneau-polices" role="tabpanel" aria-labelledby="onglet-polices" hidden={tab !== "polices"}>
          {tab === "polices" && <FontsPanel template={template} theme={theme} onTheme={setTheme} />}
        </div>

        <fieldset id="panneau-images" role="tabpanel" aria-labelledby="onglet-images" className="min-w-0" hidden={tab !== "images"}>
          <legend className="font-display text-lg font-bold">Vos images</legend>
          <p className="mt-1 text-sm text-fg-muted">
            Le logo, et la grande photo du haut de la page. Elles sont enregistrées dès que vous les choisissez.
          </p>
          <div className="mt-5 grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
            <PhotoInput
              establishmentId={establishmentId}
              kind="logo"
              value={logo}
              onChange={(photo) => saveImage("logo", photo)}
              label="Logo"
            />
            <PhotoInput
              establishmentId={establishmentId}
              kind="cover"
              value={cover}
              onChange={(photo) => saveImage("cover", photo)}
              label="Photo de couverture"
              className="max-w-sm"
            />
          </div>
          {imageError && <p className="mt-2 text-sm font-medium text-danger-text">{imageError}</p>}
        </fieldset>

        <div className="grid gap-4">
          {unsaved && !pending && state.ok !== false && (
            <p className="text-sm font-medium text-fg-muted">Vos changements ne sont pas encore enregistrés.</p>
          )}
          {(!unsaved || !state.ok) && <FormNotice state={state} />}
          {/* Sur téléphone, l'aperçu n'a pas de place à côté : il s'ouvre, et les deux boutons restent sous le pouce. */}
          <div className="sticky bottom-0 -mx-5 flex gap-3 border-t border-line bg-surface/95 px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
            <button
              type="button"
              onClick={() => setFullPreview(true)}
              className="flex h-13 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold lg:hidden"
            >
              <Eye aria-hidden="true" className="size-5" />
              Aperçu
            </button>
            <Button type="submit" size="lg" loading={pending} className="flex-1 lg:flex-none">
              {submitLabel}
            </Button>
          </div>
        </div>
      </form>

      <aside className="hidden lg:block">
        <div className="sticky top-8">
          <p className="mb-3 text-center text-xs font-semibold tracking-[0.14em] text-fg-subtle uppercase">
            Aperçu, avec une carte d&apos;exemple
          </p>
          <div className="mx-auto w-fit rounded-[2.3rem] bg-ink p-2.5 shadow-lg">
            <div className="relative h-[562px] w-[281px] overflow-hidden rounded-[1.75rem] bg-surface-sunken">
              {/* Visible tant que la page d'aperçu n'a pas fini de se charger par-dessus. */}
              <p className="absolute inset-0 grid place-content-center justify-items-center gap-3 text-sm text-fg-muted">
                <Spinner />
                Chargement de l&apos;aperçu…
              </p>
              <iframe
                key={preview}
                ref={frame}
                src={preview}
                title="Aperçu du modèle"
                className="relative h-[780px] w-[390px] origin-top-left scale-[0.7205]"
              />
            </div>
          </div>
        </div>
      </aside>

      <Dialog open={fullPreview} onOpenChange={setFullPreview}>
        <DialogContent className="h-[calc(100dvh-2rem)] max-h-none grid-rows-[auto_minmax(0,1fr)] gap-3 p-3 pt-4">
          <DialogTitle className="px-2">Aperçu</DialogTitle>
          {fullPreview && <iframe src={previewOf(template, { framed: true })} title="Aperçu du modèle" className="size-full rounded-md bg-surface-sunken" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
