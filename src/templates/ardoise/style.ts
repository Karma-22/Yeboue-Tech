import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [{ family: "Caveat", file: "caveat-700.woff2", weight: "400 700" }];

/** La poussière de craie, dessinée par le navigateur : aucun fichier à télécharger. */
const DUST = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .5 -.12'/%3E%3C/filter%3E%3Crect width='260' height='260' filter='url(%23n)' opacity='.32'/%3E%3C/svg%3E")`;

/*
 * Ardoise : le tableau noir du maquis, dans son cadre de bois. Le fond de page
 * est l'ardoise, le bandeau est le bois, la seconde couleur est la craie jaune.
 */
export const STYLE = css`
.ard {
  --chalk: var(--title-font, "Caveat"), cursive;
  position: relative; isolation: isolate; min-height: 100dvh; padding-bottom: 7rem; overflow-x: clip;
  background: var(--page); color: var(--page-ink); font-family: var(--text-font, var(--font-hanken)), system-ui, sans-serif; font-synthesis: none;
}
.ard-slate { position: sticky; top: 0; z-index: -2; height: 100lvh; margin-bottom: -100lvh; background: ${DUST}, var(--page-fill); pointer-events: none; }
/* Les traces d'éponge : de larges passages à peine plus clairs. */
.ard-slate::after { content: ""; position: absolute; inset: 0; background: repeating-linear-gradient(172deg, transparent 0 5.5rem, color-mix(in srgb, var(--page-ink) 4%, transparent) 5.5rem 9rem, transparent 9rem 13rem); }
/* Le cadre : deux montants et une traverse, en bois. */
.ard-frame { position: sticky; top: 0; z-index: 30; height: 100dvh; margin-bottom: -100dvh; border: solid var(--banner); border-width: 0.9rem 0.6rem 0; box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--banner-ink) 22%, transparent); pointer-events: none; }
.ard-chalk { font-family: var(--chalk); font-weight: 700; line-height: var(--title-leading, 0.95); overflow-wrap: anywhere; text-wrap: balance; }
.ard-in { width: 100%; max-width: 60rem; margin: 0 auto; padding: 0 1.6rem; }

.ard-hero { padding-top: 2.1rem; }
.ard-top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 2.6rem; }
.ard-table { padding: 0.15rem 0.8rem 0.25rem; border: 2px solid currentColor; border-radius: 0.7rem 0.4rem 0.8rem 0.35rem / 0.4rem 0.8rem 0.35rem 0.7rem; font-family: var(--chalk); font-weight: 700; font-size: 1.35rem; line-height: 1.1; rotate: -2deg; }
.ard-lang { margin-left: auto; font-weight: 600; text-decoration: underline; text-underline-offset: 0.25em; }
.ard-logo { width: 4.5rem; height: 4.5rem; margin-top: 1.25rem; border-radius: 50%; object-fit: cover; }
.ard-name { margin-top: 1.1rem; font-size: clamp(2.4rem, min(21vw, calc(85vw / (var(--longest, 1) * var(--title-em, 0.367)))), 9rem); line-height: var(--title-leading, 0.78); rotate: -2deg; transform-origin: 0 50%; }
.ard-word { display: inline-block; padding: 0.06em 0.12em 0.14em 0; animation: ard-write 0.85s steps(22, end) calc(var(--i) * 620ms + 200ms) backwards; }
@keyframes ard-write { from { clip-path: inset(-10% 100% -10% 0); } to { clip-path: inset(-10% 0 -10% 0); } }
.ard-line { display: block; width: min(16rem, 70%); height: 1rem; margin-top: 0.4rem; overflow: visible; }
.ard-line path { fill: none; stroke: var(--page-brand); stroke-width: 4; stroke-linecap: round; stroke-dasharray: 1; animation: ard-draw 0.8s ease-out 1.5s backwards; }
@keyframes ard-draw { from { stroke-dashoffset: 1; } }
.ard-kind { margin-top: 1.1rem; font-size: 1.0625rem; font-weight: 600; color: var(--page-muted); }
.ard-about { max-width: 30rem; margin-top: 0.3rem; font-family: var(--chalk); font-weight: 700; font-size: 1.7rem; line-height: 1.12; }
/* La photo tient au tableau par deux aimants. */
.ard-photo { position: relative; margin: 1.9rem 0 0.5rem; padding: 0.6rem 0.6rem 2.6rem; background: var(--card); color: var(--card-ink); rotate: 1.4deg; box-shadow: 0 0.7rem 1.4rem -0.6rem rgb(0 0 0 / 0.6); }
.ard-photo img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
.ard-photo figcaption { position: absolute; left: 0.9rem; right: 0.9rem; bottom: 0.35rem; font-family: var(--chalk); font-weight: 700; font-size: 1.5rem; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ard-photo::before, .ard-photo::after { content: ""; position: absolute; top: -0.7rem; width: 1.6rem; height: 1.6rem; border-radius: 50%; background: var(--brand); box-shadow: inset -0.15rem -0.2rem 0 rgb(0 0 0 / 0.22), 0 0.2rem 0.3rem rgb(0 0 0 / 0.4); }
.ard-photo::before { left: 12%; }
.ard-photo::after { right: 12%; background: var(--second); }

.ard-bar { position: sticky; top: 0.9rem; z-index: 20; margin-top: 2rem; background: var(--page); border-block: 2px solid var(--page-line); }
.ard-nav { max-width: 60rem; margin: 0 auto; gap: 1.4rem; padding: 0 1.6rem; }
.ard-nav-link { display: flex; align-items: center; height: 3.25rem; font-family: var(--chalk); font-weight: 700; font-size: 1.75rem; line-height: 1; }
.ard-nav-on { color: var(--page-brand); text-decoration: underline wavy 2px; text-underline-offset: 0.35em; }
.ard-nav-off { color: var(--page-muted); }

.ard-cat { position: relative; scroll-margin-top: 4.5rem; padding-top: 2.75rem; }
.ard-cat-head { position: relative; width: fit-content; max-width: 100%; }
.ard-cat-name { font-size: clamp(2rem, min(14vw, calc(78vw / (var(--longest, 1) * var(--title-em, 0.367)))), 5rem); padding-right: 0.15em; }
.ard-cat .ard-line { width: 11rem; margin-top: 0.1rem; }
.ard-cat .ard-line path { animation: none; stroke-dasharray: none; }
/* L'éponge et le bâton de craie (posés par motion.tsx). */
.ard-sponge { position: absolute; top: 50%; left: 0; z-index: 2; width: 4.5rem; height: 3rem; margin-top: -1.6rem; border-radius: 0.9rem 0.7rem 0.8rem 1rem; background: var(--second); box-shadow: inset 0 -0.5rem 0 rgb(0 0 0 / 0.18), 0 0.4rem 0.6rem -0.2rem rgb(0 0 0 / 0.5); pointer-events: none; }
.ard-stick { position: absolute; top: 46%; left: 0; z-index: 2; width: 2.6rem; height: 0.7rem; border-radius: 0.2rem 0.35rem 0.35rem 0.2rem; background: var(--page-ink); rotate: -48deg; transform-origin: 0 100%; box-shadow: inset 0 -0.2rem 0 rgb(0 0 0 / 0.16); pointer-events: none; }

.ard-list { display: grid; gap: 1.6rem; margin-top: 1.25rem; }
.ard-item { display: flex; align-items: center; gap: 0.9rem; }
.ard-open { display: flex; align-items: center; gap: 1.1rem; flex: 1; min-width: 0; }
/* La photo est entourée à la craie, d'un trait qui ne ferme jamais tout à fait. */
.ard-shot { position: relative; flex: none; width: 6.75rem; height: 6.75rem; padding: 0.4rem; border: 2.5px solid var(--page-ink); border-radius: 58% 42% 55% 45% / 46% 56% 44% 54%; }
.ard-shot img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
.ard-item:nth-child(even) .ard-shot { border-radius: 44% 56% 46% 54% / 55% 44% 56% 45%; }
.ard-open[data-soldout] .ard-shot { opacity: 0.45; filter: grayscale(1); }
.ard-words { flex: 1; min-width: 0; }
.ard-row { display: grid; gap: 0.2rem; }
.ard-dish { font-family: var(--chalk); font-weight: 700; font-size: 2rem; line-height: 0.98; overflow-wrap: break-word; }
.ard-open[data-soldout] .ard-dish { text-decoration: line-through 3px; opacity: 0.6; }
.ard-dots { display: none; flex: 1; min-width: 0.5rem; border-bottom: 3px dotted var(--page-line); }
.ard-price { flex: none; font-family: var(--chalk); font-weight: 700; font-size: 2rem; line-height: 1; color: var(--ard-price); white-space: nowrap; }
.ard { --ard-price: var(--page-brand); }
.ard-desc { margin-top: 0.35rem; color: var(--page-muted); font-size: 0.9375rem; line-height: 1.4; }
.ard .ard-add { width: 2.75rem; height: 2.75rem; border: 2.5px solid var(--page-ink); border-radius: 46% 54% 52% 48% / 54% 46% 54% 46%; background: none; color: var(--page-ink); }

/* Le rebord du tableau, où l'on pose les craies. */
.ard-foot { margin-top: 4rem; background: var(--banner-fill); color: var(--banner-ink); box-shadow: inset 0 0.45rem 0 color-mix(in srgb, var(--banner-ink) 16%, transparent); padding: 3rem 0 2.5rem; position: relative; }
.ard-foot::before { content: ""; position: absolute; left: 1.6rem; top: -0.85rem; width: 9.5rem; height: 0.85rem; background: linear-gradient(90deg, var(--page-ink) 0 2.6rem, transparent 2.6rem 3.2rem, var(--second) 3.2rem 5.2rem, transparent 5.2rem 5.9rem, var(--brand) 5.9rem 9.1rem, transparent 9.1rem); }
.ard-thanks { font-size: 3.4rem; }
.ard-facts { margin-top: 0.8rem; line-height: 1.5; color: var(--banner-muted); }
.ard-contact { margin-top: 1.4rem; }
.ard-contact a { min-height: 2.9rem; padding: 0 1rem; border: 2px solid currentColor; border-radius: 0.6rem; font-weight: 600; }
.ard-by { margin-top: 1.8rem; color: var(--banner-muted); }

@media (min-width: 48rem) {
  .ard-frame { border-width: 1.4rem 1.4rem 0; }
  .ard-bar { top: 1.4rem; }
  .ard-scene { display: grid; grid-template-columns: 1.25fr 1fr; gap: 3rem; align-items: center; }
  .ard-in, .ard-nav { padding-inline: 3.5rem; }
  .ard-list { grid-template-columns: 1fr 1fr; gap: 2rem 3rem; }
  .ard-shot { width: 8rem; height: 8rem; }
}
@media (prefers-reduced-motion: reduce) { .ard * { animation: none !important; } }
`;
