import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [{ family: "Marcellus", file: "marcellus-400.woff2" }];

/*
 * Clef : la réception. Le fond de page est le feutre du tableau, les cartes
 * sont les porte-clefs, le bandeau est le bois du comptoir, la seconde couleur
 * est le laiton des crochets et des numéros.
 */
export const STYLE = css`
.clf {
  --hall: var(--title-font, "Marcellus"), Georgia, serif;
  position: relative; isolation: isolate; min-height: 100dvh; padding-bottom: 7rem; overflow-x: clip;
  background: var(--page); color: var(--page-ink); font-family: var(--text-font, var(--font-hanken)), system-ui, sans-serif; font-synthesis: none;
}
.clf-felt { position: sticky; top: 0; z-index: -2; height: 100lvh; margin-bottom: -100lvh; background: var(--page-fill); pointer-events: none; }
.clf-title { font-family: var(--hall); font-weight: 400; line-height: var(--title-leading, 1.02); overflow-wrap: anywhere; text-wrap: balance; }
.clf-in { width: 100%; max-width: 64rem; margin: 0 auto; padding: 0 1.2rem; }

/* ——— Le haut : la photo par le trou de la serrure, puis le comptoir ——— */
.clf-hero { position: relative; isolation: isolate; display: flex; flex-direction: column; overflow: clip; background: var(--banner-fill); color: var(--banner-ink); }
.clf-hero[data-cover] { min-height: min(calc(var(--screen, 100svh) * 0.94), 54rem); }
.clf-scene { position: relative; flex: 1; min-height: 17rem; overflow: hidden; }
.clf-scene img { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: cover; animation: clf-near 3.6s cubic-bezier(0.3, 0.6, 0.2, 1) backwards; }
@keyframes clf-near { from { scale: 1.18; } }
.clf-door { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.clf-wood { fill: var(--banner); }
.clf-groove { fill: none; stroke: color-mix(in srgb, var(--banner-ink) 16%, var(--banner)); stroke-width: 5; }
.clf-plate { fill: var(--second); }
.clf-screw { fill: color-mix(in srgb, var(--second-ink) 55%, var(--second)); }
/* On s'approche du trou de la serrure, puis on passe à travers. */
.clf-zoom { transform-origin: 500px 465px; animation: clf-enter 2.7s cubic-bezier(0.7, 0, 0.25, 1) both; }
@keyframes clf-enter { 0%, 24% { transform: scale(1); } 36% { transform: scale(0.96); } 99.9% { visibility: visible; } 100% { transform: scale(13); visibility: hidden; } }
.clf-top { position: absolute; left: 0; right: 0; top: 0; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1rem 1.2rem; }
.clf-logo { width: 3rem; height: 3rem; border-radius: 50%; object-fit: cover; box-shadow: 0 0 0 2px var(--second); }
.clf-lang { margin-left: auto; height: 2.5rem; padding: 0 0.9rem; background: var(--banner); color: var(--banner-ink); font-weight: 600; }
.clf-desk { position: relative; z-index: 1; padding: 1.9rem 0 2rem; background: repeating-linear-gradient(90deg, rgb(0 0 0 / 0.1) 0 2px, transparent 2px 7rem), var(--banner-fill); border-top: 0.65rem solid color-mix(in srgb, var(--banner-ink) 20%, var(--banner)); }
.clf-front { display: grid; gap: 1.9rem; }
.clf-name { font-size: clamp(1.8rem, min(12.5vw, calc(87vw / (var(--longest, 1) * var(--title-em, 0.482)))), 6rem); }
.clf-hero:not([data-cover]) .clf-desk { padding-top: 5.4rem; border-top: 0; }
.clf-hero:not([data-cover]) .clf-bell { display: none; }
.clf-kind { margin-top: 0.7rem; font-weight: 700; color: var(--banner-brand); }
.clf-about { max-width: 32rem; margin-top: 0.3rem; line-height: 1.5; color: var(--banner-muted); }
/* La clef de la chambre, pendue au bord du comptoir. */
.clf-room { position: relative; justify-self: start; transform-origin: 50% -0.2rem; animation: clf-swing 2.6s ease-in-out 1.6s backwards; }
@keyframes clf-swing { 0% { rotate: 8deg; } 22% { rotate: -10deg; } 44% { rotate: 7deg; } 66% { rotate: -4deg; } 84% { rotate: 2deg; } }
.clf-bell { position: absolute; right: 1.3rem; bottom: calc(100% + 0.65rem); width: 4.6rem; height: 2.6rem; }
.clf-bell path { fill: var(--second); }
.clf-bell rect { fill: color-mix(in srgb, var(--banner-ink) 70%, var(--banner)); }

/* Un porte-clefs : son anneau, son œillet, sa plaque. */
.clf-tag { position: relative; display: block; padding: 1.5rem 1rem 1rem; border-radius: 0.5rem; background: var(--card); color: var(--card-ink); box-shadow: 0 0.5rem 0.9rem -0.5rem rgb(0 0 0 / 0.45); }
.clf-tag::before { content: ""; position: absolute; left: 50%; top: 0.5rem; width: 0.75rem; height: 0.75rem; margin-left: -0.375rem; border-radius: 50%; background: var(--page); box-shadow: 0 0 0 0.18rem var(--second); }
.clf-tag::after { content: ""; position: absolute; left: 50%; bottom: calc(100% - 0.95rem); width: 1.5rem; height: 1.7rem; margin-left: -0.75rem; border: 0.2rem solid var(--second); border-radius: 50%; }
/* Le panneton : le bout de la clef qui dépasse sous la plaque. */
.clf-key .clf-tag { z-index: 1; }
.clf-open { position: relative; }
.clf-open::after {
  --bit: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 26'%3E%3Cpath d='M3 0h7v6h8v5h-5v4h9v5H10v6H3z'/%3E%3C/svg%3E") 0 0 / contain no-repeat;
  content: ""; position: absolute; left: 18%; top: calc(100% - 2px); width: 1.55rem; height: 1.35rem; background: var(--second); -webkit-mask: var(--bit); mask: var(--bit);
}
.clf-room .clf-tag { padding: 1.7rem 1.2rem 0.9rem; text-align: center; }
.clf-room strong { display: block; font-family: var(--hall); font-weight: 400; font-size: 1.7rem; line-height: 1.1; }

.clf-bar { position: sticky; top: 0; z-index: 20; background: var(--page); border-bottom: 3px solid var(--second); }
.clf-nav { max-width: 64rem; margin: 0 auto; gap: 1.5rem; padding: 0 1.2rem; }
.clf-nav-link { display: flex; align-items: center; height: 3.3rem; font-family: var(--hall); font-size: 1.15rem; }
.clf-nav-on { color: var(--page-ink); box-shadow: inset 0 -4px 0 var(--brand); }
.clf-nav-off { color: var(--page-muted); }

/* ——— Un râtelier par catégorie ——— */
.clf-rack { scroll-margin-top: 3.5rem; padding-top: 2.8rem; }
.clf-cat-name { font-size: clamp(2.1rem, 9vw, 3.6rem); }
.clf-rail { position: relative; height: 1.1rem; margin-top: 1rem; border-radius: 0.2rem; background: var(--banner-fill); box-shadow: inset 0 -0.3rem 0 rgb(0 0 0 / 0.2); }
.clf-hooks { display: grid; grid-template-columns: 1fr 1fr; gap: 0 1rem; margin-top: -0.3rem; align-items: start; }
.clf-key { position: relative; padding: 2.1rem 0 1.9rem; transform-origin: 50% 0.4rem; }
/* Le crochet, vissé sur le râtelier. */
.clf-key::before { content: ""; position: absolute; left: 50%; top: -0.35rem; width: 0.9rem; height: 1.5rem; margin-left: -0.45rem; border: 0.22rem solid var(--second); border-top-color: transparent; border-radius: 0 0 0.6rem 0.6rem; }
.clf-open { display: block; width: 100%; }
.clf-shot { display: block; margin: 0.2rem 0 0.7rem; overflow: hidden; border-radius: 0.25rem; aspect-ratio: 1; }
.clf-shot img { display: block; width: 100%; height: 100%; object-fit: cover; }
.clf-open[data-soldout] .clf-tag { opacity: 0.62; }
.clf-open[data-soldout] img { filter: grayscale(1); }
.clf-no { display: block; margin-top: 0.15rem; font-family: var(--hall); font-size: 1.05rem; color: var(--card-muted); text-align: center; }
.clf-item { display: block; font-family: var(--hall); font-size: 1.25rem; line-height: 1.15; overflow-wrap: anywhere; }
.clf-desc { display: block; margin-top: 0.3rem; color: var(--card-muted); font-size: 0.9375rem; line-height: 1.4; }
.clf-price { display: block; margin-top: 0.5rem; padding-right: 2.6rem; font-weight: 800; color: var(--card-brand); font-variant-numeric: tabular-nums; }
.clf .clf-add { position: absolute; z-index: 2; right: 0.7rem; bottom: 2.6rem; width: 2.5rem; height: 2.5rem; border-radius: 0.35rem; }

.clf-foot { margin-top: 3.5rem; padding: 2.75rem 0 2.5rem; background: var(--banner-fill); color: var(--banner-ink); border-top: 3px solid var(--second); }
.clf-foot-name { font-size: clamp(2.1rem, 9vw, 3.8rem); }
.clf-facts { margin-top: 0.8rem; line-height: 1.55; color: var(--banner-muted); }
.clf-contact { margin-top: 1.4rem; }
.clf-contact a { min-height: 2.9rem; padding: 0 1.1rem; border: 2px solid var(--second); border-radius: 0.35rem; font-weight: 700; }
.clf-by { margin-top: 1.8rem; color: var(--banner-muted); }
@media (min-width: 48rem) {
  .clf-in, .clf-nav { padding-inline: 2.5rem; }
  .clf-top { padding-inline: 2.5rem; }
  .clf-front { grid-template-columns: 1fr auto; gap: 4rem; align-items: center; }
  .clf-bell { right: max(2.5rem, calc(50% - 29.5rem)); width: 6rem; height: 3.4rem; }
  .clf-hooks { grid-template-columns: repeat(4, 1fr); gap: 0 1.5rem; }
}
@media (prefers-reduced-motion: reduce) { .clf * { animation: none !important; } }
`;
