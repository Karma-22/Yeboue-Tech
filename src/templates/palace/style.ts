import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [{ family: "Bodoni Moda", file: "bodoni-moda-500.woff2", weight: "400 700" }];

/*
 * Palace : le hall de l'hôtel. Le bandeau est le bois des portes, la seconde
 * couleur est le laiton (filets, boutons de porte, aiguille de l'ascenseur).
 */
export const STYLE = css`
.pal {
  --bodoni: var(--title-font, "Bodoni Moda"), Didot, Georgia, serif;
  position: relative; isolation: isolate; min-height: 100dvh; padding-bottom: 7rem; overflow-x: clip;
  background: var(--page); color: var(--page-ink); font-family: var(--text-font, var(--font-hanken)), system-ui, sans-serif; font-synthesis: none;
}
.pal-ground { position: sticky; top: 0; z-index: -2; height: 100lvh; margin-bottom: -100lvh; background: var(--page-fill); pointer-events: none; }
.pal-title { font-family: var(--bodoni); font-weight: 500; line-height: var(--title-leading, 1); letter-spacing: var(--title-tracking, -0.02em); overflow-wrap: anywhere; text-wrap: balance; }
.pal-in { width: 100%; max-width: 64rem; margin: 0 auto; padding: 0 1.3rem; }

/* ——— Le hall : la photo partout, derrière deux portes ——— */
.pal-hero { position: relative; isolation: isolate; overflow: clip; background: var(--banner-fill); color: var(--banner-ink); }
.pal-hero[data-cover] .pal-over { min-height: min(calc(var(--screen, 100svh) * 0.92), 54rem); }
.pal-over { position: relative; z-index: 1; display: flex; flex-direction: column; justify-content: space-between; gap: 3rem; padding-block: 1.2rem 2.4rem; }
.pal-scene { position: absolute; inset: 0; z-index: 0; }
.pal-scene img { display: block; width: 100%; height: 100%; object-fit: cover; animation: pal-in 2.8s cubic-bezier(0.2, 0.7, 0.2, 1) backwards; }
@keyframes pal-in { from { scale: 1.16; } }
.pal-veil { position: absolute; inset: 0; background: var(--banner-fill); mask-image: linear-gradient(to top, rgb(0 0 0 / 0.95) 14%, rgb(0 0 0 / 0.84) 36%, rgb(0 0 0 / 0.1) 62%, transparent); }
.pal-top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 2.75rem; }
.pal-logo { width: 3.2rem; height: 3.2rem; border-radius: 50%; object-fit: cover; box-shadow: 0 0 0 2px var(--second); }
.pal-right { display: flex; align-items: center; gap: 0.6rem; margin-left: auto; }
.pal-chip { display: inline-flex; align-items: center; height: auto; min-height: 2.5rem; line-height: 1.15; padding: 0.3rem 1rem; background: var(--banner); color: var(--banner-ink); box-shadow: inset 0 0 0 1.5px var(--second); font-weight: 600; }
.pal-name { font-size: clamp(2rem, min(14vw, calc(86vw / (var(--longest, 1) * var(--title-em, 0.506)))), 7rem); }
.pal-kind { margin-top: 0.8rem; font-weight: 600; color: var(--banner-brand); }
.pal-about { max-width: 32rem; margin-top: 0.4rem; font-size: 1.0625rem; line-height: 1.5; color: var(--banner-muted); }
/* Les portes : deux panneaux moulurés, deux boutons de laiton. Elles tournent sur leurs gonds. */
.pal-doors { position: absolute; inset: 0; z-index: 3; perspective: 1600px; pointer-events: none; }
.pal-door {
  position: absolute; top: 0; bottom: 0; width: 50.2%; visibility: hidden; backface-visibility: hidden; background: var(--banner-fill);
  box-shadow: inset 0 0 0 3px color-mix(in srgb, var(--banner-ink) 14%, transparent);
  animation: pal-open 2.6s cubic-bezier(0.65, 0, 0.2, 1) backwards;
}
.pal-door::before, .pal-door::after { content: ""; position: absolute; left: 13%; right: 13%; border: 2px solid var(--second); box-shadow: inset 0 0 0 5px var(--banner), inset 0 0 0 6px color-mix(in srgb, var(--second) 55%, transparent); }
.pal-door::before { top: 5%; height: 48%; }
.pal-door::after { bottom: 5%; height: 36%; }
.pal-left { left: 0; transform-origin: 0 50%; --swing: -104deg; }
.pal-right-door { right: 0; transform-origin: 100% 50%; --swing: 104deg; }
.pal-knob { position: absolute; top: 54%; width: 1.3rem; height: 1.3rem; border-radius: 50%; background: var(--second); box-shadow: inset -0.15rem -0.2rem 0 rgb(0 0 0 / 0.25), 0 0.2rem 0.4rem rgb(0 0 0 / 0.35); }
.pal-left .pal-knob { right: 0.7rem; }
.pal-right-door .pal-knob { left: 0.7rem; }
@keyframes pal-open { 0%, 26% { transform: rotateY(0); visibility: visible; } 99% { visibility: visible; } 100% { transform: rotateY(var(--swing)); visibility: hidden; } }

/* ——— L'ascenseur : le cadran, son aiguille, et les étages ——— */
.pal-bar { position: sticky; top: 0; z-index: 20; display: flex; align-items: stretch; background: var(--banner-fill); color: var(--banner-ink); border-top: 3px solid var(--second); }
.pal-dial { position: relative; flex: none; width: 6.4rem; height: 4rem; margin-left: 0.6rem; overflow: hidden; }
.pal-dial svg { position: absolute; left: 0; top: 0.35rem; width: 100%; height: 3.5rem; overflow: visible; }
.pal-dial text { fill: var(--banner-ink); font: 600 13px var(--bodoni); text-anchor: middle; dominant-baseline: middle; }
.pal-dial path { fill: none; stroke: var(--second); stroke-width: 2.5; }
.pal-needle { stroke: var(--second); stroke-width: 3.5; stroke-linecap: round; }
.pal-hub { fill: var(--second); }
.pal-nav { position: relative; flex: 1; min-width: 0; gap: 1.5rem; padding: 0 1.1rem; }
.pal-nav-link { display: flex; align-items: center; height: 4rem; font-family: var(--bodoni); font-weight: 500; font-size: 1.2rem; }
.pal-nav-on { color: var(--banner-ink); box-shadow: inset 0 -3px 0 var(--second); }
.pal-nav-off { color: var(--banner-muted); }

/* ——— Les étages ——— */
.pal-cat { scroll-margin-top: 4.2rem; padding-top: 3.2rem; }
.pal-floor { display: flex; align-items: center; gap: 1rem; }
.pal-plate { display: grid; place-items: center; flex: none; min-width: 3.4rem; height: 3.4rem; padding: 0 0.6rem; background: var(--second); color: var(--second-ink); font-family: var(--bodoni); font-size: 1.5rem; box-shadow: inset 0 0 0 3px var(--second), inset 0 0 0 4.5px color-mix(in srgb, var(--second-ink) 45%, transparent); }
.pal-cat-name { font-size: clamp(2.1rem, 9vw, 3.6rem); }
.pal-grid { display: grid; gap: 1.6rem; margin-top: 1.7rem; }
.pal-item { position: relative; }
.pal-open { display: block; width: 100%; }
.pal-shot { position: relative; display: block; overflow: hidden; aspect-ratio: 16 / 10; background: color-mix(in srgb, var(--page-ink) 8%, var(--page)); }
.pal-shot::after { content: ""; position: absolute; inset: 0.7rem; border: 1.5px solid rgb(255 255 255 / 0.75); pointer-events: none; }
.pal-shot img { display: block; width: 100%; height: 100%; object-fit: cover; }
.pal-open[data-soldout] .pal-shot img { filter: grayscale(1) brightness(0.85); }
.pal-words { display: block; padding: 0.9rem 4rem 0 0; }
.pal-line { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.pal-dish { font-family: var(--bodoni); font-weight: 500; font-size: 1.6rem; line-height: 1.12; overflow-wrap: anywhere; }
.pal-price { font-weight: 700; color: var(--page-brand); font-variant-numeric: tabular-nums; white-space: nowrap; }
.pal-desc { display: block; margin-top: 0.3rem; color: var(--page-muted); line-height: 1.45; }
.pal .pal-add { position: absolute; right: 0; bottom: 0; width: 2.9rem; height: 2.9rem; border-radius: 0; }
/* Un service sans photo : une plaque de porte gravée. */
.pal-item[data-plate] { padding: 1.15rem 1.2rem; background: var(--card); color: var(--card-ink); box-shadow: inset 0 0 0 1.5px var(--second), inset 0 0 0 5px var(--card), inset 0 0 0 6px color-mix(in srgb, var(--second) 45%, transparent); }
.pal-item[data-plate] .pal-words { padding: 0 3.6rem 0 0; }
.pal-item[data-plate] .pal-price { color: var(--card-brand); }
.pal-item[data-plate] .pal-desc { color: var(--card-muted); }
.pal-item[data-plate] .pal-open[data-soldout] { opacity: 0.55; }
.pal .pal-item[data-plate] .pal-add { right: 1.1rem; bottom: 1.1rem; }

.pal-foot { margin-top: 4rem; padding: 3rem 0; background: var(--banner-fill); color: var(--banner-ink); border-top: 3px solid var(--second); text-align: center; }
.pal-foot-name { font-size: clamp(2.2rem, 9vw, 4rem); }
.pal-facts { margin-top: 1rem; line-height: 1.6; color: var(--banner-muted); }
.pal-contact { justify-content: center; margin-top: 1.5rem; }
.pal-contact a { min-height: 3rem; padding: 0 1.2rem; box-shadow: inset 0 0 0 1.5px var(--second); font-weight: 600; }
.pal-by { margin-top: 1.9rem; color: var(--banner-muted); }

@media (min-width: 48rem) {
  .pal-in { padding-inline: 2.5rem; }
  .pal-dial { margin-left: 2.5rem; }
  .pal-door::before, .pal-door::after { left: 22%; right: 22%; }
  .pal-grid { grid-template-columns: 1fr 1fr; gap: 2.6rem 2rem; }
}
@media (prefers-reduced-motion: reduce) { .pal * { animation: none !important; } }
`;
