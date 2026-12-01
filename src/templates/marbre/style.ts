import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [{ family: "Cinzel", file: "cinzel-var.woff2", weight: "400 900" }];

/*
 * Marbre : la table de marbre. La pierre est un pochoir (public/textures, fait
 * par scripts/marble-texture.mjs) posé sur la couleur du texte : les veines
 * suivent toutes les couleurs du gérant. La seconde couleur est le laiton.
 */
export const STYLE = css`
.mrb {
  --cut: var(--title-font, "Cinzel"), Georgia, serif;
  position: relative; isolation: isolate; min-height: 100dvh; padding-bottom: 7rem; overflow-x: clip;
  background: var(--page); color: var(--page-ink); font-family: var(--text-font, var(--font-hanken)), system-ui, sans-serif; font-synthesis: none;
}
.mrb-slab { position: sticky; top: 0; z-index: -2; height: 100lvh; margin-bottom: -100lvh; overflow: hidden; background: var(--page-fill); pointer-events: none; }
.mrb-stone { --cut-out: url("/textures/marbre.webp") var(--at, 50% 50%) / var(--big, cover) no-repeat; position: absolute; inset: 0; opacity: var(--deep, 0.42); background: currentColor; -webkit-mask: var(--cut-out); mask: var(--cut-out); pointer-events: none; }
.mrb-title { font-family: var(--cut); font-weight: 600; line-height: var(--title-leading, 1.04); letter-spacing: var(--title-tracking, 0); overflow-wrap: anywhere; text-wrap: balance; }
.mrb-in { width: 100%; max-width: 66rem; margin: 0 auto; padding: 0 1.3rem; }

/* ——— Le haut : la photo partout, le nom gravé sur une plaque ——— */
.mrb-hero { position: relative; isolation: isolate; overflow: clip; display: flex; flex-direction: column; justify-content: space-between; min-height: min(calc(var(--screen, 100svh) * 0.94), 54rem); background: var(--banner-fill); color: var(--banner-ink); }
.mrb-cover { position: absolute; inset: 0; z-index: -1; overflow: hidden; }
.mrb-cover img { display: block; width: 100%; height: 100%; object-fit: cover; animation: mrb-near 3s cubic-bezier(0.2, 0.7, 0.2, 1) backwards; }
@keyframes mrb-near { from { scale: 1.14; } }
.mrb-top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 2.75rem; padding-top: 1rem; }
.mrb-logo { width: 3.2rem; height: 3.2rem; object-fit: cover; box-shadow: 0 0 0 2px var(--second); }
.mrb-right { display: flex; gap: 0.6rem; margin-left: auto; }
.mrb-chip { display: inline-flex; align-items: center; height: auto; min-height: 2.5rem; line-height: 1.15; padding: 0.3rem 1rem; background: var(--banner); color: var(--banner-ink); box-shadow: inset 0 0 0 1.5px var(--second); font-weight: 600; }
/* La plaque : du marbre, un filet de laiton posé à l'intérieur, quatre vis. */
.mrb-plaque { position: relative; margin: 0 1.1rem 1.6rem; padding: 2.1rem 1.6rem; background: var(--banner-fill); text-align: center; overflow: hidden; animation: mrb-fix 1.1s cubic-bezier(0.2, 0.8, 0.2, 1) 0.2s backwards; }
@keyframes mrb-fix { from { opacity: 0; translate: 0 3rem; } }
.mrb-inlay { position: absolute; inset: 0.7rem; width: calc(100% - 1.4rem); height: calc(100% - 1.4rem); pointer-events: none; overflow: visible; }
.mrb-inlay rect { fill: none; stroke: var(--second); stroke-width: 2; vector-effect: non-scaling-stroke; stroke-dasharray: 1; }
.mrb-plaque .mrb-inlay rect { animation: mrb-set 1.8s ease-in-out 0.9s backwards; }
@keyframes mrb-set { from { stroke-dashoffset: 1; } }
.mrb-plaque > h1, .mrb-plaque > p { position: relative; }
.mrb-name { font-size: clamp(1.6rem, min(11.5vw, calc(75vw / (var(--longest, 1) * var(--title-em, 0.597)))), 5.5rem); }
/* Le nom se grave lettre après lettre : d'abord le laiton, puis sa couleur. */
.mrb-letter { animation: mrb-cut 0.9s linear calc(var(--i) * 55ms + 900ms) backwards; }
@keyframes mrb-cut { from { opacity: 0; color: var(--second); } 25%, 45% { opacity: 1; color: var(--second); } }
.mrb-kind { margin-top: 0.8rem; font-weight: 600; color: var(--banner-brand); }
.mrb-about { max-width: 32rem; margin: 0.4rem auto 0; line-height: 1.5; color: var(--banner-muted); }

.mrb-bar { position: sticky; top: 0; z-index: 20; background: var(--page); border-block: 2px solid var(--second); }
.mrb-nav { max-width: 66rem; margin: 0 auto; gap: 1.6rem; padding: 0 1.3rem; }
.mrb-nav-link { display: flex; align-items: center; height: 3.3rem; font-family: var(--cut); font-weight: 600; font-size: 1rem; }
.mrb-nav-on { color: var(--page-brand); box-shadow: inset 0 -4px 0 var(--second); }
.mrb-nav-off { color: var(--page-muted); }

.mrb-cat { scroll-margin-top: 3.6rem; padding-top: 3.2rem; }
.mrb-cat-head { display: flex; align-items: center; gap: 1rem; }
.mrb-cat-name { font-size: clamp(1.9rem, 8vw, 3.3rem); }
.mrb-rule { flex: 1; height: 2px; background: var(--second); transform-origin: left; }
.mrb-grid { display: grid; gap: 1.4rem; margin-top: 1.7rem; }
.mrb-dish { position: relative; background: var(--card); color: var(--card-ink); overflow: hidden; }
.mrb-dish > .mrb-inlay { z-index: 2; inset: 0.55rem; width: calc(100% - 1.1rem); height: calc(100% - 1.1rem); }
.mrb-open { position: relative; display: block; width: 100%; }
.mrb-shot { display: block; overflow: hidden; aspect-ratio: 16 / 10; }
.mrb-shot img { display: block; width: 100%; height: 100%; object-fit: cover; }
.mrb-open[data-soldout] img { filter: grayscale(1) brightness(0.8); }
.mrb-words { position: relative; display: block; padding: 1.2rem 4.4rem 1.6rem 1.5rem; }
.mrb-dish[data-stone] .mrb-words { padding-top: 1.6rem; }
.mrb-dish[data-stone] .mrb-open { display: flex; align-items: center; height: 100%; }
.mrb-open[data-soldout] .mrb-words { opacity: 0.6; }
.mrb-item { display: block; font-family: var(--cut); font-weight: 600; font-size: 1.3rem; line-height: 1.2; overflow-wrap: anywhere; }
.mrb-desc { display: block; margin-top: 0.35rem; color: var(--card-muted); line-height: 1.45; }
.mrb-price { display: block; margin-top: 0.6rem; font-weight: 800; font-size: 1.125rem; color: var(--card-brand); font-variant-numeric: tabular-nums; }
.mrb .mrb-add { position: absolute; right: 1.2rem; bottom: 1.2rem; z-index: 3; width: 2.8rem; height: 2.8rem; border-radius: 0; background: var(--second); color: var(--second-ink); }

.mrb-foot { margin-top: 4rem; padding: 3rem 0 2.6rem; background: var(--banner-fill); color: var(--banner-ink); border-top: 2px solid var(--second); text-align: center; }
.mrb-foot-name { font-size: clamp(2rem, 9vw, 3.6rem); }
.mrb-facts { margin-top: 0.9rem; line-height: 1.6; color: var(--banner-muted); }
.mrb-contact { justify-content: center; margin-top: 1.5rem; }
.mrb-contact a { min-height: 2.9rem; padding: 0 1.2rem; box-shadow: inset 0 0 0 2px var(--second); font-weight: 600; }
.mrb-by { margin-top: 1.9rem; color: var(--banner-muted); }
@media (min-width: 48rem) {
  .mrb-in, .mrb-nav { padding-inline: 2.5rem; }
  .mrb-plaque { width: min(46rem, calc(100% - 5rem)); margin: 0 auto 2.5rem; padding: 2.8rem 3rem; }
  .mrb-grid { grid-template-columns: 1fr 1fr; gap: 1.8rem; }
  .mrb-dish:first-child { grid-column: 1 / -1; }
  .mrb-dish:first-child:not([data-stone]) .mrb-open { display: grid; grid-template-columns: 1.6fr 1fr; align-items: center; }
  .mrb-dish:first-child:not([data-stone]) .mrb-shot { aspect-ratio: auto; height: 25rem; }
  .mrb-dish:first-child .mrb-item { font-size: 2rem; }
}
@media (prefers-reduced-motion: reduce) { .mrb * { animation: none !important; } }
`;
