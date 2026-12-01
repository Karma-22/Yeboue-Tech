import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [{ family: "Abril Fatface", file: "abril-fatface-400.woff2" }];

/*
 * Magazine : une revue. La couverture, ses titres et son code-barres ; puis une
 * rubrique par catégorie, avec un sujet à la une, une lettrine, et les pages
 * qui se tournent sur les photos (motion.tsx).
 */
export const STYLE = css`
.mag {
  --fat: var(--title-font, "Abril Fatface"), Didot, Georgia, serif;
  position: relative; isolation: isolate; min-height: 100dvh; padding-bottom: 7rem; overflow-x: clip;
  background: var(--page); color: var(--page-ink); font-family: var(--text-font, var(--font-hanken)), system-ui, sans-serif; font-synthesis: none;
}
.mag-ground { position: sticky; top: 0; z-index: -2; height: 100lvh; margin-bottom: -100lvh; background: var(--page-fill); pointer-events: none; }
.mag-title { font-family: var(--fat); font-weight: 400; line-height: var(--title-leading, 0.98); letter-spacing: var(--title-tracking, -0.015em); overflow-wrap: anywhere; text-wrap: balance; }
.mag-in { width: 100%; max-width: 70rem; margin: 0 auto; padding: 0 1.15rem; }

/* ——— La couverture ——— */
.mag-turning { overflow: clip; }
.mag-cover { position: relative; isolation: isolate; overflow: clip; display: flex; flex-direction: column; min-height: min(calc(var(--screen, 100svh) * 0.96), 58rem); background: var(--banner-fill); color: var(--banner-ink); transform-origin: 0 50%; }
.mag-photo { position: absolute; inset: 0; z-index: -2; overflow: hidden; }
.mag-photo img { display: block; width: 100%; height: 100%; object-fit: cover; }
.mag-veil { position: absolute; inset: 0; z-index: -1; background: var(--banner-fill); mask-image: linear-gradient(to bottom, rgb(0 0 0 / 0.9), rgb(0 0 0 / 0.72) 20%, rgb(0 0 0 / 0.12) 44%, rgb(0 0 0 / 0.24) 56%, rgb(0 0 0 / 0.93) 92%); }
.mag-mast { padding: 1rem 1.15rem 0; text-align: center; }
.mag-name { font-size: clamp(2.2rem, min(18.5vw, calc(88vw / (var(--longest, 1) * var(--title-em, 0.511)))), 12.5rem); line-height: var(--title-leading, 0.86); }
.mag-issue { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 2.5rem; margin-top: 0.8rem; border-block: 1.5px solid currentColor; font-weight: 600; text-align: left; }
.mag-issue p { padding: 0.35rem 0; }
.mag-logo { width: 3rem; height: 3rem; margin: 0 auto 0.6rem; object-fit: cover; }
.mag-lang { height: auto; padding: 0; text-decoration: underline; text-underline-offset: 0.25em; }
.mag-foot-cover { display: flex; align-items: flex-end; justify-content: space-between; gap: 1.2rem; margin-top: auto; padding: 1.5rem 1.15rem; }
.mag-lines { display: grid; gap: 0.35rem; min-width: 0; }
.mag-about { max-width: 28rem; margin-bottom: 0.9rem; font-size: 1.0625rem; line-height: 1.4; }
.mag-line { font-family: var(--fat); font-size: 1.5rem; line-height: 1.1; overflow-wrap: anywhere; }
.mag-line:first-of-type { font-size: clamp(2.3rem, 10.5vw, 4.5rem); line-height: 1; }
.mag-line span { margin-left: 0.5rem; font-family: var(--text-font, var(--font-hanken)), sans-serif; font-size: 0.9375rem; font-weight: 600; white-space: nowrap; color: var(--banner-muted); }
/* Le code-barres de la couverture. */
.mag-code { flex: none; padding: 0.5rem 0.55rem 0.35rem; background: var(--card); color: var(--card-ink); text-align: center; font-size: 0.8125rem; font-weight: 700; max-width: 7.6rem; }
.mag-bars { display: block; height: 2.9rem; margin-bottom: 0.3rem; background: repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 4px, currentColor 4px 5px, transparent 5px 8px, currentColor 8px 11px, transparent 11px 13px); }
/* Les pages : elles couvrent la couverture, et se feuillettent vite. */
.mag-pages { position: absolute; inset: 0; z-index: 3; perspective: 1800px; pointer-events: none; }
.mag-page { position: absolute; inset: 0; visibility: hidden; transform-origin: 0 50%; backface-visibility: hidden; background: var(--card); animation: mag-turn 0.95s cubic-bezier(0.55, 0.05, 0.35, 1) calc(var(--i) * 190ms + 250ms) backwards; z-index: calc(9 - var(--i)); }
.mag-page::before { content: ""; position: absolute; left: 9%; right: 9%; top: 9%; height: 40%; background: var(--plate, var(--second)); }
.mag-page::after { content: ""; position: absolute; left: 9%; right: 9%; top: 54%; bottom: 9%; background: linear-gradient(90deg, transparent 47%, var(--card) 47% 53%, transparent 53%), repeating-linear-gradient(0deg, color-mix(in srgb, var(--card-ink) 34%, transparent) 0 3px, transparent 3px 0.85rem); }
.mag-page:nth-child(2) { --plate: var(--brand); }
.mag-page:nth-child(2)::before { top: 51%; height: 40%; }
.mag-page:nth-child(2)::after { top: 9%; bottom: 53%; }
.mag-page:nth-child(3) { --plate: var(--banner); }
.mag-page:nth-child(3)::before { top: 0; left: 0; right: 0; height: 62%; }
.mag-page:nth-child(3)::after { top: 67%; }
@keyframes mag-turn { 0% { transform: rotateY(0); visibility: visible; } 99% { visibility: visible; } 100% { transform: rotateY(-124deg); visibility: hidden; } }

.mag-bar { position: sticky; top: 0; z-index: 20; background: var(--page); border-bottom: 2px solid var(--page-ink); }
.mag-nav { max-width: 70rem; margin: 0 auto; gap: 1.6rem; padding: 0 1.15rem; }
.mag-nav-link { display: flex; align-items: center; height: 3.3rem; font-family: var(--fat); font-size: 1.2rem; }
.mag-nav-on { color: var(--page-ink); box-shadow: inset 0 -0.35rem 0 var(--brand); }
.mag-nav-off { color: var(--page-muted); }

/* ——— Une rubrique ——— */
.mag-cat { scroll-margin-top: 3.4rem; padding-top: 3.2rem; overflow-x: clip; }
.mag-cat-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; padding-bottom: 0.5rem; border-bottom: 0.4rem solid var(--page-ink); }
.mag-cat-name { font-size: clamp(2rem, min(16vw, calc(72vw / (var(--longest, 1) * var(--title-em, 0.511)))), 8rem); line-height: var(--title-leading, 0.9); }
.mag-folio { flex: none; font-weight: 700; padding-bottom: 0.3rem; }
.mag-open { display: block; width: 100%; }
.mag-shot { position: relative; display: block; overflow: hidden; perspective: 1400px; background: color-mix(in srgb, var(--page-ink) 8%, var(--page)); }
.mag-shot img { display: block; width: 100%; height: 100%; object-fit: cover; }
.mag-open[data-soldout] .mag-shot { filter: grayscale(1); opacity: 0.7; }
/* Sans photo : une lettrine géante, sur un aplat. */
.mag-initial { container-type: inline-size; display: grid; place-items: center; background: var(--second); color: var(--second-ink); }
.mag-initial span { font-family: var(--fat); font-size: 92cqw; line-height: 1; translate: 0 -4%; }
.mag-other:nth-child(3n + 2) .mag-initial { background: var(--button-fill); color: var(--button-ink); }
.mag-other:nth-child(3n) .mag-initial { background: var(--banner-fill); color: var(--banner-ink); }
.mag-price { font-family: var(--fat); font-variant-numeric: tabular-nums; white-space: nowrap; }
.mag-desc { display: block; color: var(--page-muted); line-height: 1.45; }
.mag .mag-add { width: 2.75rem; height: 2.75rem; border-radius: 0; }

/* Le sujet à la une : la photo d'un bord à l'autre, le titre qui la chevauche. */
.mag-lead { position: relative; margin-top: 1.2rem; }
.mag-lead .mag-shot { margin: 0 -1.15rem; aspect-ratio: 4 / 4.4; }
.mag-block { position: relative; display: block; width: calc(100% - 1.5rem); margin-top: -3.6rem; padding: 1.1rem 1.1rem 0.2rem 0; background: var(--page); }
.mag-lead .mag-item { display: block; font-family: var(--fat); font-size: clamp(2.4rem, 11.5vw, 5rem); line-height: 0.98; letter-spacing: -0.01em; overflow-wrap: anywhere; text-wrap: balance; }
.mag-lead .mag-desc { margin-top: 0.8rem; font-size: 1.125rem; }
.mag-lead .mag-desc::first-letter { float: left; padding: 0.04em 0.12em 0 0; font-family: var(--fat); font-size: 3.5em; line-height: 0.82; color: var(--page-brand); }
.mag-buy { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1.1rem; padding-top: 0.8rem; border-top: 1.5px solid var(--page-ink); clear: both; }
.mag-lead .mag-price { font-size: 2rem; }

/* Les autres sujets : deux colonnes, décalées comme dans une revue. */
.mag-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem 1.15rem; margin-top: 2.6rem; }
.mag-other { position: relative; display: flex; flex-direction: column; }
.mag-other:nth-child(even) { margin-top: 2.4rem; margin-bottom: -2.4rem; }
.mag-other .mag-shot { aspect-ratio: 4 / 5; }
.mag-other .mag-item { display: block; margin-top: 0.7rem; font-family: var(--fat); font-size: 1.5rem; line-height: 1.04; overflow-wrap: anywhere; }
.mag-other .mag-desc { margin-top: 0.35rem; font-size: 0.9375rem; }
.mag-other .mag-buy { margin-top: auto; padding-top: 0.5rem; border-top: 0; }
.mag-other .mag-price { font-size: 1.25rem; }
.mag-grid > .mag-other:only-child { grid-column: 1 / -1; }
.mag-grid > .mag-other:only-child .mag-shot { aspect-ratio: 16 / 10; }
.mag-grid:has(> .mag-other:last-child:nth-child(even)) { padding-bottom: 2.4rem; }

.mag-foot { margin-top: 4.5rem; padding: 2.75rem 0 2.5rem; background: var(--banner-fill); color: var(--banner-ink); }
.mag-foot-name { font-size: clamp(3rem, 15vw, 9rem); line-height: var(--title-leading, 0.9); }
.mag-facts { display: grid; gap: 1rem; margin-top: 1.4rem; padding-top: 1rem; border-top: 1.5px solid currentColor; line-height: 1.5; }
.mag-facts dt { font-weight: 700; }
.mag-facts dd { color: var(--banner-muted); }
.mag-contact { margin-top: 1.4rem; }
.mag-contact a { min-height: 2.9rem; padding: 0 1.1rem; border: 1.5px solid currentColor; font-weight: 700; }
.mag-by { margin-top: 1.8rem; color: var(--banner-muted); }
@media (min-width: 48rem) {
  .mag-in, .mag-nav { padding-inline: 2.5rem; }
  .mag-mast { padding: 1.2rem 2.5rem 0; }
  .mag-foot-cover { padding: 2rem 2.5rem; }
  .mag-lead .mag-shot { margin: 0; aspect-ratio: auto; height: 30rem; }
  .mag-block { width: min(38rem, 70%); margin-top: -6rem; padding: 1.6rem 2rem 0.2rem 0; }
  .mag-grid { grid-template-columns: repeat(var(--cols, 3), 1fr); gap: 2.6rem 2rem; }
  .mag-grid[data-wide] > .mag-other .mag-shot { aspect-ratio: 16 / 11; }
  .mag-grid[data-wide] .mag-initial span { font-size: 52cqw; }
  .mag-facts { grid-template-columns: 1fr 1fr; }
}
@media (prefers-reduced-motion: reduce) { .mag * { animation: none !important; } }
`;
