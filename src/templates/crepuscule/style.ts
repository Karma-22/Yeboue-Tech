import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [{ family: "Righteous", file: "righteous-400.woff2" }];

/*
 * Crépuscule : le soir sur la lagune, en papier découpé. Le bandeau est le ciel,
 * le fond de page est la façade, la seconde couleur est le soleil et la lumière
 * des fenêtres. Que des aplats : le soir se fait par bandes.
 */
export const STYLE = css`
.crp {
  --sign: var(--title-font, "Righteous"), system-ui, sans-serif;
  position: relative; isolation: isolate; min-height: 100dvh; padding-bottom: 7rem; overflow-x: clip;
  background: var(--page); color: var(--page-ink); font-family: var(--text-font, var(--font-hanken)), system-ui, sans-serif; font-synthesis: none;
}
/* La façade : un appareillage de briques à peine marqué. */
.crp-wall { position: sticky; top: 0; z-index: -2; height: 100lvh; margin-bottom: -100lvh; pointer-events: none; background: repeating-linear-gradient(0deg, color-mix(in srgb, var(--page-ink) 7%, transparent) 0 1.5px, transparent 1.5px 1.5rem), repeating-linear-gradient(90deg, color-mix(in srgb, var(--page-ink) 4%, transparent) 0 1.5px, transparent 1.5px 4rem), var(--page-fill); }
.crp-title { font-family: var(--sign); font-weight: 400; line-height: var(--title-leading, 1); overflow-wrap: anywhere; text-wrap: balance; }
.crp-in { width: 100%; max-width: 66rem; margin: 0 auto; padding: 0 1.2rem; }

/* ——— Le ciel, le soleil, la ville ——— */
.crp-sky { position: relative; isolation: isolate; overflow: clip; min-height: min(calc(var(--screen, 100svh) * 0.94), 54rem); display: flex; flex-direction: column; background: var(--banner-fill); color: var(--banner-ink); }
.crp-bands { position: absolute; inset: 0; z-index: -2; }
.crp-band { position: absolute; left: 0; right: 0; bottom: 0; background: color-mix(in srgb, var(--brand) calc(var(--b) * 10%), var(--banner)); }
.crp-view { position: relative; z-index: -1; flex: 1; min-height: 20rem; margin-top: 1.25rem; }
.crp-scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.crp-sun { fill: var(--second); animation: crp-set 3.4s cubic-bezier(0.3, 0.6, 0.3, 1) backwards; }
@keyframes crp-set { from { translate: 0 -78px; } }
.crp-far { fill: color-mix(in srgb, var(--page) 60%, var(--banner)); }
.crp-cable { fill: none; stroke: color-mix(in srgb, var(--page) 60%, var(--banner)); stroke-width: 1.6; }
.crp-light { fill: var(--second); opacity: 0.16; }
.crp-water { fill: color-mix(in srgb, var(--banner) 68%, var(--page)); }
.crp-glints { fill: var(--second); }
.crp-near { fill: var(--page); }
.crp-frond { fill: none; stroke: var(--page); stroke-width: 3.4; stroke-linecap: round; }
.crp-pole { fill: none; stroke: var(--page); stroke-width: 2.6; stroke-linecap: round; }
.crp-glass path, .crp-glass circle { fill: none; stroke: var(--page-ink); stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
.crp-glass .crp-drink-in { fill: var(--brand); stroke: none; }
.crp-glass .crp-slice { fill: var(--second); }
.crp-glass .crp-thin { stroke-width: 1.6; }
.crp-top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 2.75rem; padding-top: 1rem; }
.crp-logo { width: 3rem; height: 3rem; border-radius: 0.35rem; object-fit: cover; }
.crp-right { display: flex; gap: 0.6rem; margin-left: auto; }
.crp-chip { display: inline-flex; align-items: center; height: auto; min-height: 2.5rem; line-height: 1.15; padding: 0.3rem 0.95rem; background: var(--page); color: var(--page-ink); font-weight: 600; }
.crp-head { padding-top: 1.4rem; text-align: center; }
.crp-name { font-size: clamp(2rem, min(16vw, calc(87vw / (var(--longest, 1) * var(--title-em, 0.505)))), 8.5rem); line-height: var(--title-leading, 0.92); }
.crp-word { display: inline-block; animation: crp-rise 0.8s cubic-bezier(0.2, 0.9, 0.3, 1) calc(var(--i) * 140ms + 150ms) backwards; }
@keyframes crp-rise { from { opacity: 0; translate: 0 0.5em; } }
.crp-kind { margin-top: 0.8rem; font-weight: 700; }
.crp-about { max-width: 30rem; margin: 0.3rem auto 0; line-height: 1.5; }

.crp-bar { position: sticky; top: 0; z-index: 20; background: var(--page); border-bottom: 3px solid var(--second); }
.crp-nav { max-width: 66rem; margin: 0 auto; gap: 1.5rem; padding: 0 1.2rem; }
.crp-nav-link { display: flex; align-items: center; height: 3.3rem; font-family: var(--sign); font-size: 1.15rem; }
.crp-nav-on { color: var(--page-brand); box-shadow: inset 0 -4px 0 var(--brand); }
.crp-nav-off { color: var(--page-muted); }

/* ——— Un étage par catégorie : une enseigne, puis des fenêtres ——— */
.crp-floor { scroll-margin-top: 3.5rem; padding: 2.6rem 0 2.4rem; border-bottom: 0.7rem solid color-mix(in srgb, var(--page-ink) 14%, var(--page)); }
.crp-floor:last-child { border-bottom: 0; }
.crp-cat-name { font-size: clamp(2.2rem, 10vw, 4rem); color: var(--page-brand); }
.crp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.7rem 1rem; margin-top: 1.5rem; }
.crp-item { position: relative; }
.crp-open { display: block; width: 100%; }
/* La fenêtre : son cadre, sa lumière, ses deux volets, son appui. */
.crp-window { position: relative; display: block; aspect-ratio: 4 / 5; border: 0.35rem solid var(--card); background: color-mix(in srgb, var(--second) 24%, var(--card)); overflow: hidden; }
.crp-window img { display: block; width: 100%; height: 100%; object-fit: cover; }
.crp-window[data-lit] { display: grid; place-content: center; padding: 0.75rem; background: var(--second); color: var(--second-ink); font-family: var(--sign); font-size: 1.5rem; line-height: 1.05; text-align: center; overflow-wrap: anywhere; }
.crp-item:nth-child(3n + 2) .crp-window[data-lit] { background: var(--button-fill); color: var(--button-ink); }
.crp-item:nth-child(3n) .crp-window[data-lit] { background: var(--banner-fill); color: var(--banner-ink); }
.crp-open[data-soldout] .crp-window { filter: grayscale(1) brightness(0.6); }
.crp-shutter { position: absolute; top: 0; bottom: 0; width: 50.5%; background: repeating-linear-gradient(0deg, rgb(0 0 0 / 0.18) 0 2px, transparent 2px 0.6rem), var(--brand); }
.crp-sill { display: block; height: 0.7rem; margin: 0 -0.35rem; background: var(--card); }
.crp-words { display: block; padding: 0.65rem 2.9rem 0 0; }
.crp-drink { display: block; font-family: var(--sign); font-size: 1.15rem; line-height: 1.15; overflow-wrap: anywhere; }
.crp-price { display: block; margin-top: 0.2rem; font-weight: 800; color: var(--page-brand); font-variant-numeric: tabular-nums; }
.crp-desc { display: block; margin-top: 0.2rem; color: var(--page-muted); font-size: 0.9375rem; line-height: 1.4; }
.crp .crp-add { position: absolute; right: -0.1rem; bottom: 0; width: 2.6rem; height: 2.6rem; border-radius: 0.3rem; }
.crp-grid > .crp-item:first-child { grid-column: 1 / -1; }
.crp-grid > .crp-item:first-child .crp-window { aspect-ratio: 16 / 11; }
.crp-grid > .crp-item:first-child .crp-drink { font-size: 1.75rem; }
.crp-grid > .crp-item:last-child:nth-child(even) { grid-column: 1 / -1; }
.crp-grid > .crp-item:last-child:nth-child(even) .crp-window { aspect-ratio: 16 / 9; }

.crp-foot { padding: 2.75rem 0 2.5rem; background: var(--banner-fill); color: var(--banner-ink); border-top: 3px solid var(--second); }
.crp-foot-name { font-size: clamp(2.3rem, 10vw, 4.5rem); }
.crp-facts { margin-top: 0.8rem; line-height: 1.55; color: var(--banner-muted); }
.crp-contact { margin-top: 1.4rem; }
.crp-contact a { min-height: 2.9rem; padding: 0 1.1rem; border: 2px solid currentColor; font-weight: 700; }
.crp-by { margin-top: 1.8rem; color: var(--banner-muted); }
@media (min-width: 48rem) {
  .crp-in, .crp-nav { padding-inline: 2.5rem; }
  .crp-name { font-size: clamp(3rem, min(8.4vw, calc(70vw / (var(--longest, 1) * var(--title-em, 0.505)))), 7.5rem); }
  .crp-grid { grid-template-columns: repeat(4, 1fr); gap: 2.4rem 1.6rem; }
  .crp-grid > .crp-item:first-child { grid-column: span 2; grid-row: span 2; }
  .crp-grid > .crp-item:first-child .crp-window { aspect-ratio: 1; }
  .crp-grid > .crp-item:last-child:nth-child(even) { grid-column: auto; }
  .crp-grid > .crp-item:last-child:nth-child(even) .crp-window { aspect-ratio: 4 / 5; }
  /* Pas de trou à droite : deux ou trois articles s'étirent, un article seul sur sa ligne prend sa largeur. */
  .crp-grid[data-count="2"] > .crp-item { grid-column: span 2; grid-row: auto; }
  .crp-grid[data-count="2"] > .crp-item .crp-window { aspect-ratio: 16 / 11; }
  .crp-grid[data-count="3"] > .crp-item { grid-row: span 2; }
  .crp-grid[data-count="3"] > .crp-item:not(:first-child) .crp-window { aspect-ratio: 10 / 21; }
  .crp-grid > .crp-item:last-child:nth-child(4) { grid-column: span 2; }
  .crp-grid > .crp-item:last-child:nth-child(4) .crp-window { aspect-ratio: 2 / 1; }
  .crp-grid > .crp-item:last-child:nth-child(4n + 6) { grid-column: 1 / -1; }
  .crp-grid > .crp-item:last-child:nth-child(4n + 6) .crp-window { aspect-ratio: 3 / 1; }
}
@media (prefers-reduced-motion: reduce) { .crp * { animation: none !important; } }
`;
