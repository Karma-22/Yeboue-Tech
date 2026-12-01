import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [{ family: "Caprasimo", file: "caprasimo-400.woff2" }];

/*
 * Comptoir : le bar, la nuit. Le bandeau est le bois du comptoir, la seconde
 * couleur est le zinc et les sous-verres, la couleur principale est la boisson.
 * Des objets dessinés et des aplats ; aucune lueur.
 */
export const STYLE = css`
.cmp {
  --sign: var(--title-font, "Caprasimo"), Georgia, serif;
  position: relative; isolation: isolate; min-height: 100dvh; padding-bottom: 7rem; overflow-x: clip;
  background: var(--page); color: var(--page-ink); font-family: var(--text-font, var(--font-hanken)), system-ui, sans-serif; font-synthesis: none;
}
.cmp-ground { position: sticky; top: 0; z-index: -2; height: 100lvh; margin-bottom: -100lvh; background: var(--page-fill); pointer-events: none; }
.cmp-title { font-family: var(--sign); font-weight: 400; line-height: var(--title-leading, 1); letter-spacing: var(--title-tracking, -0.01em); overflow-wrap: anywhere; text-wrap: balance; }
.cmp-in { width: 100%; max-width: 70rem; margin: 0 auto; padding: 0 1.2rem; }

/* ——— Le bar : les verres pendus, la photo, le comptoir ——— */
.cmp-hero { position: relative; isolation: isolate; display: flex; flex-direction: column; overflow: clip; background: var(--banner-fill); color: var(--banner-ink); }
.cmp-hero[data-cover] { min-height: min(calc(var(--screen, 100svh) * 0.94), 54rem); }
.cmp-top { position: relative; z-index: 2; background: var(--banner-fill); border-bottom: 0.5rem solid var(--second); }
.cmp-line { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 3.6rem; }
.cmp-logo { width: 2.6rem; height: 2.6rem; border-radius: 50%; object-fit: cover; }
.cmp-right { display: flex; align-items: center; gap: 1rem; margin-left: auto; font-weight: 700; }
.cmp-lang { padding: 0; text-decoration: underline; text-underline-offset: 0.25em; }
.cmp-rack { position: absolute; left: 0; right: 0; top: calc(100% + 0.5rem); display: flex; justify-content: space-evenly; padding: 0 0.5rem; pointer-events: none; }
.cmp-hang { width: 2.7rem; height: 4.95rem; overflow: visible; transform-origin: 50% 0; }
.cmp-hang path { fill: none; stroke: var(--banner-ink); stroke-width: 2.4; stroke-linejoin: round; stroke-linecap: round; }
.cmp-hang .cmp-clear { fill: color-mix(in srgb, var(--banner-ink) 22%, transparent); stroke: none; }
.cmp-hang:nth-child(n + 8) { display: none; }
.cmp-scene { position: relative; flex: 1; min-height: 19rem; overflow: hidden; }
.cmp-scene img { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: cover; }
.cmp-counter { position: relative; z-index: 1; padding: 1.5rem 0 2rem; border-top: 0.75rem solid var(--second); background: var(--banner-fill); }
.cmp-hero:not([data-cover]) .cmp-counter { border-top: 0; padding-top: 7rem; }
/* Les deux verres glissent le long du comptoir, et s'arrêtent. */
.cmp-served { position: absolute; right: 1.1rem; bottom: calc(100% + 0.72rem); display: flex; align-items: flex-end; gap: 0.5rem; }
.cmp-pushed { display: block; transform-origin: 50% 100%; animation: cmp-push 1.9s cubic-bezier(0.1, 0.75, 0.15, 1) 0.35s backwards; }
.cmp-pushed + .cmp-pushed { animation-delay: 0.75s; }
@keyframes cmp-push { from { translate: 105vw 0; rotate: -9deg; } 62% { translate: -0.6rem 0; rotate: 4deg; } 82% { translate: 0.15rem 0; rotate: -1.5deg; } }
.cmp-glass { display: block; overflow: visible; }
.cmp-served .cmp-glass { width: 4.6rem; height: 5.75rem; }
.cmp-glass path { fill: none; stroke: var(--glass-ink, var(--banner-ink)); stroke-width: 4; stroke-linejoin: round; stroke-linecap: round; }
.cmp-glass .cmp-liquid { fill: var(--glass-drink, var(--brand)); stroke: none; transform-box: fill-box; transform-origin: 50% 100%; }
.cmp-glass .cmp-solid { fill: var(--glass-solid, var(--second)); }
.cmp-name { font-size: clamp(2rem, min(14vw, calc(87vw / (var(--longest, 1) * var(--title-em, 0.553)))), 7rem); line-height: var(--title-leading, 0.94); }
.cmp-kind { margin-top: 0.7rem; font-weight: 700; color: var(--banner-brand); }
.cmp-about { max-width: 34rem; margin-top: 0.3rem; line-height: 1.5; color: var(--banner-muted); }

.cmp-bar { position: sticky; top: 0; z-index: 20; background: var(--page); border-bottom: 2px solid var(--page-line); }
.cmp-nav { max-width: 70rem; margin: 0 auto; gap: 1.5rem; padding: 0 1.2rem; }
.cmp-nav-link { display: flex; align-items: center; height: 3.3rem; font-family: var(--sign); font-size: 1.15rem; }
.cmp-nav-on { color: var(--page-brand); box-shadow: inset 0 -0.3rem 0 var(--brand); }
.cmp-nav-off { color: var(--page-muted); }

/* ——— Une étagère par catégorie ——— */
.cmp-cat { scroll-margin-top: 3.5rem; padding-top: 2.8rem; }
.cmp-cat-name { font-size: clamp(2.4rem, 11vw, 4.5rem); }
.cmp-row { display: flex; gap: 0.9rem; margin-top: 1.3rem; padding: 0 1.2rem; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scroll-padding: 0 1.2rem; scrollbar-width: none; }
.cmp-row::-webkit-scrollbar { display: none; }
.cmp-card { position: relative; flex: none; width: 68vw; max-width: 17rem; scroll-snap-align: start; display: flex; flex-direction: column; background: var(--card); color: var(--card-ink); transform-origin: 50% 100%; }
.cmp-card:only-child { width: 100%; max-width: 30rem; }
.cmp-open { position: relative; display: block; width: 100%; flex: 1; }
.cmp-shot { position: relative; display: block; aspect-ratio: 4 / 5; overflow: hidden; background: color-mix(in srgb, var(--card-ink) 10%, var(--card)); }
.cmp-card:only-child .cmp-shot { aspect-ratio: 16 / 11; }
.cmp-shot img { display: block; width: 100%; height: 100%; object-fit: cover; }
/* Sans photo : un aplat, et un verre dessiné qui se remplit. */
.cmp-shot[data-tile] { display: grid; place-items: center; background: var(--second); --glass-ink: var(--second-ink); --glass-solid: var(--card); }
.cmp-card:nth-child(even) .cmp-shot[data-tile] { background: var(--button-fill); --glass-ink: var(--button-ink); --glass-drink: var(--second); }
.cmp-shot[data-tile] .cmp-glass { width: 56%; height: 72%; margin-bottom: 1.5rem; }
.cmp-open[data-soldout] .cmp-shot { filter: grayscale(1) brightness(0.75); }
.cmp-off { position: absolute; left: 0; top: 0; padding: 0.35rem 0.8rem; background: var(--card); color: var(--card-ink); font-weight: 700; }
/* Le sous-verre : le prix. */
.cmp-coaster { position: absolute; left: 0.8rem; bottom: 0.8rem; display: grid; place-content: center; width: 4.9rem; height: 4.9rem; border-radius: 50%; background: var(--second); color: var(--second-ink); text-align: center; line-height: 1; box-shadow: inset 0 0 0 0.28rem var(--second), inset 0 0 0 0.4rem color-mix(in srgb, var(--second-ink) 75%, transparent); }
.cmp-shot[data-tile] .cmp-coaster { background: var(--card); color: var(--card-ink); box-shadow: inset 0 0 0 0.28rem var(--card), inset 0 0 0 0.4rem color-mix(in srgb, var(--card-ink) 70%, transparent); }
.cmp-coaster b { font-family: var(--sign); font-weight: 400; font-size: 1.2rem; font-variant-numeric: tabular-nums; }
.cmp-coaster[data-long] b { font-size: 0.9rem; overflow-wrap: anywhere; padding: 0 0.6rem; }
.cmp-coaster small { font-size: 0.8125rem; font-weight: 700; }
.cmp-words { display: block; padding: 0.85rem 3.6rem 1rem 0.95rem; }
.cmp-item { display: block; font-family: var(--sign); font-size: 1.3rem; line-height: 1.12; overflow-wrap: anywhere; }
.cmp-desc { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; margin-top: 0.3rem; color: var(--card-muted); font-size: 0.9375rem; line-height: 1.4; }
.cmp .cmp-add { position: absolute; right: 0.8rem; bottom: 0.8rem; width: 2.75rem; height: 2.75rem; }
.cmp-plank { height: 0.8rem; background: color-mix(in srgb, var(--second) 55%, var(--page)); border-bottom: 0.3rem solid color-mix(in srgb, var(--second) 26%, var(--page)); transform-origin: left; }

.cmp-foot { position: relative; margin-top: 4rem; padding: 2.75rem 0 2.5rem; background: var(--banner-fill); color: var(--banner-ink); border-top: 0.75rem solid var(--second); }
.cmp-foot-name { font-size: clamp(2.3rem, 11vw, 5rem); }
.cmp-facts { margin-top: 0.8rem; line-height: 1.55; color: var(--banner-muted); }
.cmp-contact { margin-top: 1.4rem; }
.cmp-contact a { min-height: 2.9rem; padding: 0 1.1rem; border: 2px solid currentColor; font-weight: 700; }
.cmp-by { margin-top: 1.8rem; color: var(--banner-muted); }
@media (min-width: 48rem) {
  .cmp-in, .cmp-nav { padding-inline: 2.5rem; }
  .cmp-hang { width: 3.4rem; height: 6.2rem; }
  .cmp-hang:nth-child(n) { display: block; }
  .cmp-served { right: max(2.5rem, calc(50% - 32.5rem)); gap: 1.2rem; }
  .cmp-served .cmp-glass { width: 6.8rem; height: 8.5rem; }
  .cmp-row { max-width: 70rem; margin-inline: auto; padding-inline: 2.5rem; overflow: visible; display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.6rem 1.2rem; }
  .cmp-card, .cmp-card:only-child { width: auto; max-width: none; }
  .cmp-card:only-child { grid-column: span 2; }
}
@media (prefers-reduced-motion: reduce) { .cmp * { animation: none !important; } }
`;
