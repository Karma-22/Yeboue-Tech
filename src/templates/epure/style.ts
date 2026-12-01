import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [
  { family: "IBM Plex Mono", file: "ibm-plex-mono-400.woff2" },
  { family: "IBM Plex Mono", file: "ibm-plex-mono-600.woff2", weight: "600" },
];

/*
 * Épure : le plan d'architecte. Du papier quadrillé, des traits fins, un
 * cartouche ; le prix d'un plat est sa cote, entre deux flèches.
 */
export const STYLE = css`
.epu {
  --mono: var(--title-font, "IBM Plex Mono"), ui-monospace, monospace;
  --fine: color-mix(in srgb, var(--page-ink) 34%, transparent);
  position: relative; isolation: isolate; min-height: 100dvh; padding-bottom: 7rem; overflow-x: clip;
  background: var(--page); color: var(--page-ink); font-family: var(--text-font, "IBM Plex Mono"), ui-monospace, monospace; font-synthesis: none;
}
/* Le quadrillage : un carreau fin, et un trait plus net tous les cinq. */
.epu-sheet {
  position: sticky; top: 0; z-index: -2; height: 100lvh; margin-bottom: -100lvh; pointer-events: none;
  background:
    linear-gradient(color-mix(in srgb, var(--page-ink) 13%, transparent) 1px, transparent 1px) 0 0 / 100% 5rem,
    linear-gradient(90deg, color-mix(in srgb, var(--page-ink) 13%, transparent) 1px, transparent 1px) 0 0 / 5rem 100%,
    linear-gradient(color-mix(in srgb, var(--page-ink) 6%, transparent) 1px, transparent 1px) 0 0 / 100% 1rem,
    linear-gradient(90deg, color-mix(in srgb, var(--page-ink) 6%, transparent) 1px, transparent 1px) 0 0 / 1rem 100%,
    var(--page-fill);
}
.epu-in { width: 100%; max-width: 66rem; margin: 0 auto; padding: 0 1.15rem; }
.epu-title { font-family: var(--mono); font-weight: 600; letter-spacing: var(--title-tracking, -0.04em); line-height: var(--title-leading, 0.98); overflow-wrap: anywhere; text-wrap: balance; }

/* ——— Le haut : la façade, cotée, et le cartouche ——— */
.epu-hero { padding-top: 1.15rem; }
.epu-top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 2.5rem; font-size: 0.9375rem; }
.epu-table { padding: 0.35rem 0.7rem; background: var(--page-ink); color: var(--page); font-weight: 600; }
.epu-lang { margin-left: auto; padding: 0; text-decoration: underline; text-underline-offset: 0.25em; }
.epu-name { margin-top: 1.4rem; font-size: clamp(1.8rem, min(13vw, calc(88vw / (var(--longest, 1) * var(--title-em, 0.56)))), 6.5rem); }
.epu-about { max-width: 34rem; margin-top: 0.9rem; line-height: 1.45; color: var(--page-muted); }
.epu-figure { position: relative; margin-top: 2.6rem; }
.epu-frame { position: relative; padding: 0.4rem; border: 1.5px solid var(--page-ink); background: var(--page); }
.epu-frame img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
/* Les repères de coupe, aux quatre coins. */
.epu-frame::before, .epu-frame::after { content: ""; position: absolute; width: 1.1rem; height: calc(100% + 2rem); top: -1rem; border-block: 1.5px solid var(--page-ink); clip-path: none; border-inline: 0; }
.epu-frame::before { left: -1px; border-left: 0; }
.epu-frame::after { right: -1px; }

/* Une cote : deux flèches, un trait, une valeur au milieu. */
.epu-dim { display: flex; align-items: center; gap: 0.5rem; color: var(--page-brand); font-family: var(--mono); font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.epu-dim::before, .epu-dim::after { content: ""; flex: 1; height: 0.7rem; background: linear-gradient(currentColor 0 0) center / 100% 1.5px no-repeat; transform: scaleX(var(--open, 1)); }
.epu-dim::before { transform-origin: right; clip-path: none; border-left: 1.5px solid currentColor; }
.epu-dim::after { transform-origin: left; border-right: 1.5px solid currentColor; }
.epu-figure > .epu-dim { position: absolute; left: 0; right: 0; top: -1.7rem; font-size: 0.9375rem; }

.epu-cartouche { display: grid; grid-template-columns: 1fr 1fr; margin-top: 1.6rem; border: 1.5px solid var(--page-ink); background: var(--card); color: var(--card-ink); font-size: 0.9375rem; }
.epu-cell { padding: 0.55rem 0.75rem 0.65rem; border-top: 1px solid var(--card-line); min-width: 0; }
.epu-cell:nth-child(-n + 2) { border-top: 0; }
.epu-cell:nth-child(even) { border-left: 1px solid var(--card-line); }
.epu-cell dt { font-size: 0.8125rem; color: var(--card-muted); }
.epu-cell dd { font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.epu-wide { grid-column: 1 / -1; border-left: 0 !important; }

.epu-bar { position: sticky; top: 0; z-index: 20; margin-top: 2rem; background: var(--page); border-block: 1.5px solid var(--page-ink); }
.epu-nav { max-width: 66rem; margin: 0 auto; padding: 0 1.15rem; }
.epu-nav-link { display: flex; align-items: center; height: 3rem; padding: 0 1rem; border-right: 1px solid var(--page-line); font-size: 0.9375rem; }
.epu-nav-link:first-child { border-left: 1px solid var(--page-line); }
.epu-nav-on { background: var(--page-ink); color: var(--page); font-weight: 600; }
.epu-nav-off { color: var(--page-ink); }

/* ——— Une planche par catégorie ——— */
.epu-cat { scroll-margin-top: 3.5rem; padding-top: 3rem; }
.epu-cat-head { display: flex; align-items: flex-end; gap: 0.9rem; }
.epu-cat-name { font-size: clamp(1.9rem, 8vw, 3.25rem); }
.epu-cat-rule { flex: 1; height: 1.5px; margin-bottom: 0.55em; background: var(--page-ink); transform-origin: left; }
.epu-no { display: grid; place-items: center; flex: none; width: 2.6rem; height: 2.6rem; border: 1.5px solid var(--page-ink); border-radius: 50%; font-weight: 600; }

.epu-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2.4rem 1.15rem; margin-top: 2.4rem; }
.epu-piece { position: relative; display: flex; flex-direction: column; }
.epu-open { display: block; width: 100%; }
.epu-shot { position: relative; display: block; padding: 0.3rem; border: 1.5px solid var(--page-ink); background: var(--page); aspect-ratio: 1; }
.epu-shot img { display: block; width: 100%; height: 100%; object-fit: cover; }
.epu-open[data-soldout] img { filter: grayscale(1); opacity: 0.45; }
.epu-piece .epu-dim { margin-bottom: 0.45rem; font-size: 1rem; }
.epu-text { display: grid; grid-template-columns: auto 1fr; gap: 0 0.6rem; padding-top: 0.6rem; }
.epu-ref { font-weight: 600; color: var(--page-brand); }
.epu-item { font-family: var(--mono); font-weight: 600; line-height: 1.25; overflow-wrap: anywhere; }
.epu-desc { grid-column: 2; margin-top: 0.2rem; color: var(--page-muted); font-size: 0.875rem; line-height: 1.4; }
.epu .epu-add { width: 2.75rem; height: 2.75rem; border-radius: 0; border: 1.5px solid var(--page-ink); background: var(--page); color: var(--page-ink); }
.epu-piece > .epu-add { position: absolute; right: -0.35rem; top: calc(1.95rem + 100cqw - 2.2rem); }
.epu-piece { container-type: inline-size; }
.epu-grid > .epu-piece:first-child { grid-column: 1 / -1; }
.epu-grid > .epu-piece:first-child .epu-shot { aspect-ratio: 16 / 11; }
.epu-grid > .epu-piece:first-child > .epu-add { top: calc(1.95rem + 68.75cqw - 2.2rem); }
.epu-grid > .epu-piece:first-child .epu-dim { font-size: 1.25rem; }
.epu-grid > .epu-piece:first-child .epu-item { font-size: 1.375rem; }

/* Le dernier, seul sur sa ligne, s'allonge : sa photo à gauche. */
.epu-grid > .epu-piece:last-child:nth-child(even) { grid-column: 1 / -1; }
.epu-grid > .epu-piece:last-child:nth-child(even) .epu-open { display: grid; grid-template-columns: calc(50% - 0.575rem) 1fr; column-gap: 1.15rem; }
.epu-grid > .epu-piece:last-child:nth-child(even) .epu-dim { grid-column: 1 / -1; }
.epu-grid > .epu-piece:last-child:nth-child(even) .epu-text { align-content: start; padding-top: 0; }
.epu-grid > .epu-piece:last-child:nth-child(even) > .epu-add { right: 0; top: auto; bottom: 0; }

/* La nomenclature : ce qui n'a pas de photo. Repère, désignation, cote. */
.epu-parts { margin-top: 2.4rem; border: 1.5px solid var(--page-ink); background: var(--card); color: var(--card-ink); }
.epu-row { display: flex; align-items: center; gap: 0.75rem; padding-right: 0.6rem; }
.epu-row + .epu-row { border-top: 1px solid var(--card-line); }
.epu-row-open { display: grid; grid-template-columns: 3.4rem 1fr auto; align-items: baseline; flex: 1; min-width: 0; padding: 0.8rem 0; }
.epu-row-open[data-soldout] { opacity: 0.55; }
.epu-row .epu-ref { padding-left: 0.8rem; color: var(--card-brand); }
.epu-row .epu-desc { color: var(--card-muted); }
.epu-cost { padding-left: 0.75rem; font-weight: 600; color: var(--card-brand); font-variant-numeric: tabular-nums; white-space: nowrap; }
.epu-row > .epu-add { width: 2.5rem; height: 2.5rem; border-color: var(--card-ink); background: none; color: var(--card-ink); }

.epu-foot { margin-top: 4rem; border-top: 1.5px solid var(--page-ink); background: var(--banner-fill); color: var(--banner-ink); padding: 2.25rem 0 2.5rem; }
.epu-foot-name { font-size: clamp(1.9rem, 8vw, 3.5rem); }
.epu-facts { margin-top: 0.8rem; line-height: 1.55; color: var(--banner-muted); }
.epu-contact { margin-top: 1.3rem; }
.epu-contact a { min-height: 2.9rem; padding: 0 1rem; border: 1.5px solid currentColor; font-weight: 600; }
.epu-by { margin-top: 1.8rem; color: var(--banner-muted); }

@media (min-width: 48rem) {
  .epu-in, .epu-nav { padding-inline: 2.5rem; }
  .epu-scene { display: grid; grid-template-columns: 1fr 1.15fr; gap: 3.5rem; align-items: end; }
  .epu-cartouche { grid-template-columns: repeat(4, 1fr); }
  .epu-cell:nth-child(-n + 4) { border-top: 0; }
  .epu-cell:nth-child(n + 2) { border-left: 1px solid var(--card-line); }
  .epu-wide { grid-column: auto; }
  .epu-grid { grid-template-columns: repeat(4, 1fr); gap: 2.6rem 1.75rem; }
  .epu-grid > .epu-piece:first-child { grid-column: span 2; grid-row: span 2; }
  .epu-grid > .epu-piece:first-child .epu-shot { aspect-ratio: 1; }
  .epu-grid > .epu-piece:first-child > .epu-add { top: calc(1.95rem + 100cqw - 2.2rem); }
  .epu-grid > .epu-piece:last-child:nth-child(even) { grid-column: auto; }
  .epu-grid > .epu-piece:last-child:nth-child(2) { grid-column: span 2; grid-row: span 2; }
  .epu-grid > .epu-piece:last-child:nth-child(even) .epu-open { display: block; }
  .epu-grid > .epu-piece:last-child:nth-child(even) .epu-text { padding-top: 0.6rem; }
  .epu-grid > .epu-piece:last-child:nth-child(even) > .epu-add { right: -0.35rem; bottom: auto; top: calc(1.95rem + 100cqw - 2.2rem); }
  .epu-parts[data-long] { display: grid; grid-template-columns: 1fr 1fr; }
  .epu-parts[data-long] .epu-row:nth-child(2) { border-top: 0; }
  .epu-parts[data-long] .epu-row:nth-child(even) { border-left: 1px solid var(--card-line); }
}
`;
