import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [{ family: "Fraunces", file: "fraunces-400-italic.woff2", style: "italic" }];

/*
 * Table d'hôte : la carte reliée. La page est la nappe, la carte est le papier,
 * le bandeau est la couverture, la seconde couleur est le signet et les filets.
 */
export const STYLE = css`
.tdh {
  --serif: var(--title-font, "Fraunces"), Georgia, serif;
  position: relative; isolation: isolate; min-height: 100dvh; padding: 0 0.7rem 7rem; overflow-x: clip;
  background: var(--page); color: var(--page-ink); font-family: var(--text-font, var(--font-hanken)), system-ui, sans-serif; font-synthesis: none;
}
/* La nappe : un tissage, dessiné en deux trames. */
.tdh-cloth {
  position: sticky; top: 0; z-index: -2; height: 100lvh; margin: 0 -0.7rem -100lvh; pointer-events: none;
  background: repeating-linear-gradient(0deg, color-mix(in srgb, var(--page-ink) 5%, transparent) 0 1px, transparent 1px 4px), repeating-linear-gradient(90deg, color-mix(in srgb, var(--page-ink) 4%, transparent) 0 1px, transparent 1px 4px), var(--page-fill);
}
.tdh-serif { font-family: var(--serif); font-style: var(--tdh-slant, italic); font-weight: 400; line-height: var(--title-leading, 1); letter-spacing: var(--title-tracking, -0.01em); overflow-wrap: anywhere; text-wrap: balance; }

/* ——— La carte, et sa couverture qui s'ouvre ——— */
.tdh-book { position: relative; max-width: 56rem; margin: 0 auto; padding-top: 0.9rem; perspective: 1800px; }
.tdh-paper { position: relative; background: var(--card); color: var(--card-ink); box-shadow: 0 1.2rem 2.4rem -1.6rem rgb(0 0 0 / 0.55), inset 1.4rem 0 1.4rem -1.4rem rgb(0 0 0 / 0.22); }
.tdh-paper::before { content: ""; position: absolute; inset: 0.6rem; border: 1.5px solid var(--card-ink); outline: 1px solid var(--card-line); outline-offset: -0.4rem; pointer-events: none; }
.tdh-cover {
  position: absolute; inset: 0.9rem 0 auto; z-index: 40; height: min(calc(var(--screen, 100svh) - 1.8rem), 54rem); display: grid; place-content: center; justify-items: center; gap: 1.4rem; padding: 2rem; text-align: center;
  background: var(--banner-fill); color: var(--banner-ink); transform-origin: 0 50%; backface-visibility: hidden; pointer-events: none; visibility: hidden;
  box-shadow: inset 0.9rem 0 0 -0.35rem rgb(0 0 0 / 0.28), 0 1rem 2rem -1rem rgb(0 0 0 / 0.6);
  animation: tdh-open 2.5s cubic-bezier(0.6, 0, 0.2, 1) backwards;
}
.tdh-cover::before { content: ""; position: absolute; inset: 1rem 1rem 1rem 1.9rem; border: 2px solid var(--second); }
.tdh-cover .tdh-serif { font-size: clamp(2.6rem, 12vw, 4.5rem); }
@keyframes tdh-open { 0%, 32% { transform: rotateY(0); visibility: visible; } 99% { visibility: visible; } 100% { transform: rotateY(-168deg); visibility: hidden; } }
/* Le signet dépasse du haut de la carte. */
.tdh-ribbon { position: absolute; right: 2.2rem; top: 0; z-index: 3; width: 1.5rem; height: 8.5rem; background: var(--second); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 0.8rem), 0 100%); transform-origin: top; animation: tdh-drop 0.9s cubic-bezier(0.3, 0.9, 0.3, 1.1) 1.9s backwards; }
@keyframes tdh-drop { from { transform: scaleY(0); } }

.tdh-head { position: relative; padding: 2rem 1.8rem 2.6rem; text-align: center; }
.tdh-top { display: flex; align-items: center; gap: 1rem; min-height: 2.4rem; padding-right: 4rem; font-size: 0.9375rem; font-weight: 600; }
.tdh-lang { padding: 0; text-decoration: underline; text-underline-offset: 0.25em; }
.tdh-logo { width: 4.5rem; height: 4.5rem; margin: 1rem auto 0; border-radius: 50%; object-fit: cover; }
.tdh-name { margin-top: 2.6rem; font-size: clamp(2rem, min(14vw, calc(77vw / (var(--longest, 1) * var(--title-em, 0.5)))), 6rem); }
.tdh-orn { display: block; width: 13rem; height: 1.25rem; margin: 1.1rem auto 0; color: var(--second); overflow: visible; }
.tdh-kind { margin-top: 1.1rem; font-weight: 600; color: var(--card-brand); }
.tdh-about { max-width: 26rem; margin: 0.6rem auto 0; font-size: 1.3rem; line-height: 1.35; color: var(--card-muted); }
/* La photo, dans un cadre ovale. */
.tdh-portrait { width: min(17rem, 72%); margin: 2rem auto 0; padding: 0.5rem; border: 1.5px solid var(--second); border-radius: 50%; }
.tdh-portrait img { display: block; width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: 50%; }

.tdh-bar { position: sticky; top: 0; z-index: 20; background: var(--card); border-block: 1.5px solid var(--card-ink); }
.tdh-nav { width: max-content; max-width: 100%; margin: 0 auto; gap: 1.8rem; padding: 0 1.6rem; }
.tdh-nav-link { display: flex; align-items: center; height: 3.1rem; font-family: var(--serif); font-style: var(--tdh-slant, italic); font-size: 1.2rem; border-bottom: 3px solid transparent; }
.tdh-nav-on { color: var(--card-brand); border-color: var(--second); }
.tdh-nav-off { color: var(--card-muted); }

.tdh-cat { scroll-margin-top: 3.25rem; padding: 3.2rem 1.8rem 0; }
.tdh-cat-name { display: flex; align-items: center; justify-content: center; gap: 1rem; font-size: clamp(2.2rem, 9vw, 3.5rem); text-align: center; }
.tdh-cat-name::before, .tdh-cat-name::after { content: ""; flex: 1; height: 1.5px; background: var(--second); transform: scaleX(var(--open, 1)); }
.tdh-cat-name::before { transform-origin: right; }
.tdh-cat-name::after { transform-origin: left; }

.tdh-list { display: grid; gap: 2.6rem; margin-top: 1.8rem; }
.tdh-item { display: grid; justify-items: center; text-align: center; }
.tdh-open { display: block; width: 100%; text-align: center; }
/* Le médaillon : chaque plat dans son ovale, cerclé d'un filet. */
.tdh-oval { display: block; width: min(15rem, 78%); margin: 0 auto 1rem; padding: 0.4rem; border: 1.5px solid var(--second); border-radius: 50%; }
.tdh-oval img { display: block; width: 100%; aspect-ratio: 5 / 4; object-fit: cover; border-radius: 50%; }
.tdh-open[data-soldout] .tdh-oval { opacity: 0.5; filter: grayscale(1); }
.tdh-dish { display: block; font-family: var(--serif); font-style: var(--tdh-slant, italic); font-size: 1.65rem; line-height: 1.15; overflow-wrap: anywhere; }
.tdh-desc { display: block; max-width: 22rem; margin: 0.35rem auto 0; color: var(--card-muted); line-height: 1.45; }
.tdh-price { display: block; margin-top: 0.55rem; font-weight: 700; font-size: 1.0625rem; color: var(--card-brand); font-variant-numeric: tabular-nums; }
.tdh .tdh-add { width: 2.75rem; height: 2.75rem; margin-top: 0.8rem; border: 1.5px solid var(--second); background: none; color: var(--card-ink); }

.tdh-foot { margin-top: 3.5rem; padding: 2.75rem 1.8rem 3rem; background: var(--banner-fill); color: var(--banner-ink); text-align: center; position: relative; }
.tdh-foot::before { content: ""; position: absolute; inset: 0.8rem; border: 2px solid var(--second); pointer-events: none; }
.tdh-thanks { font-size: 2.6rem; }
.tdh-facts { margin-top: 1rem; line-height: 1.6; color: var(--banner-muted); }
.tdh-contact { position: relative; justify-content: center; margin-top: 1.4rem; }
.tdh-contact a { min-height: 2.9rem; padding: 0 1.1rem; border: 1.5px solid var(--second); font-weight: 600; }
.tdh-by { position: relative; margin-top: 1.8rem; color: var(--banner-muted); }

@media (min-width: 48rem) {
  .tdh { padding-inline: 2rem; }
  .tdh-cloth { margin-inline: -2rem; }
  .tdh-head { padding: 2.6rem 4rem 3.4rem; }
  .tdh-cat { padding-inline: 4rem; }
  .tdh-list { grid-template-columns: 1fr 1fr; gap: 3.2rem 3rem; align-items: start; }
  .tdh-item:last-child:nth-child(odd) { grid-column: 1 / -1; }
}
@media (prefers-reduced-motion: reduce) { .tdh * { animation: none !important; } }
`;
