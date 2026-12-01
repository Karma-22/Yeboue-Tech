import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [{ family: "Anton", file: "anton-400.woff2" }];

/*
 * Marché : la caisse du marché. Le bandeau est la peinture de la caisse, la
 * seconde couleur celle des étiquettes. Chaque rayon a son grand aplat ; les
 * produits dessinés prennent les tons du fond où ils sont posés (--t0 à --t2).
 */
export const STYLE = css`
.mch {
  --big: var(--title-font, "Anton"), Impact, sans-serif;
  --t0: var(--brand); --t1: var(--second); --t2: var(--page-ink); --line: var(--page);
  position: relative; isolation: isolate; min-height: 100dvh; overflow-x: clip;
  background: var(--page); color: var(--page-ink); font-family: var(--text-font, var(--font-hanken)), system-ui, sans-serif; font-synthesis: none;
}
.mch-ground { position: sticky; top: 0; z-index: -2; height: 100lvh; margin-bottom: -100lvh; background: var(--page-fill); pointer-events: none; }
.mch-title { font-family: var(--big); font-weight: 400; line-height: var(--title-leading, 0.98); letter-spacing: var(--title-tracking, 0); text-transform: var(--title-case, uppercase); overflow-wrap: anywhere; text-wrap: balance; }
.mch-in { width: 100%; max-width: 70rem; margin: 0 auto; padding: 0 1.15rem; }
.mch-produce { display: block; overflow: visible; }
.mch-produce[data-tone="0"] { --a: var(--t0); --b: var(--t2); }
.mch-produce[data-tone="1"] { --a: var(--t1); --b: var(--t2); }
.mch-produce[data-tone="2"] { --a: var(--t2); --b: var(--t1); }
.mch-a { fill: var(--a); }
.mch-b { fill: var(--b); }
.mch-c { fill: none; stroke: var(--line); stroke-width: 3.5; stroke-linecap: round; }

/* ——— Le haut : la photo, et la caisse devant ——— */
.mch-hero { --t0: var(--second); --t1: var(--page); --t2: var(--page-ink); --line: var(--banner); position: relative; isolation: isolate; display: flex; flex-direction: column; overflow: clip; background: var(--banner-fill); color: var(--banner-ink); }
.mch-hero[data-cover] { min-height: min(calc(var(--screen, 100svh) * 0.95), 56rem); }
.mch-photo { position: absolute; inset: 0; z-index: -2; overflow: hidden; background: var(--second); }
.mch-photo img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 30%; }
.mch-top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1rem 1.15rem; }
.mch-logo { width: 3rem; height: 3rem; object-fit: cover; }
.mch-right { display: flex; gap: 0.6rem; margin-left: auto; }
.mch-chip { display: inline-flex; align-items: center; height: auto; min-height: 2.5rem; line-height: 1.15; padding: 0.3rem 0.9rem; background: var(--second); color: var(--second-ink); font-weight: 700; }
.mch-crate { position: relative; margin-top: auto; padding-top: 10.5rem; }
.mch-hero:not([data-cover]) .mch-crate { padding-top: 9rem; }
/* Les produits tombent dans la caisse, et rebondissent. */
.mch-pile { position: absolute; left: 0; right: 0; top: 0; height: 10.5rem; z-index: -1; }
.mch-fall { position: absolute; left: var(--x); bottom: var(--y); width: var(--s); height: var(--s); margin-left: calc(var(--s) / -2); rotate: var(--r); animation: mch-fall 1.5s cubic-bezier(0.5, 0, 0.9, 0.6) var(--d) backwards; }
.mch-fall:nth-child(n + 11) { display: none; }
@keyframes mch-fall {
  0% { translate: 0 -105svh; rotate: calc(var(--r) - 260deg); }
  52% { translate: 0 0; rotate: calc(var(--r) + 14deg); animation-timing-function: cubic-bezier(0.1, 0.6, 0.4, 1); }
  68% { translate: 0 -2.2rem; rotate: calc(var(--r) - 7deg); animation-timing-function: cubic-bezier(0.6, 0, 0.9, 0.5); }
  82% { translate: 0 0; rotate: calc(var(--r) + 3deg); animation-timing-function: cubic-bezier(0.1, 0.6, 0.4, 1); }
  91% { translate: 0 -0.5rem; }
  100% { translate: 0 0; rotate: var(--r); }
}
/* Les planches : les joints passent par-dessus les lettres, comme sur du bois peint. */
.mch-planks { position: relative; overflow: clip; padding: 1.2rem 0 1.7rem; background: var(--banner-fill); border-inline: 0.9rem solid color-mix(in srgb, var(--banner-ink) 26%, var(--banner)); animation: mch-thud 0.5s ease-out 1.35s; }
.mch-name::after { content: ""; position: absolute; left: -50vw; right: -50vw; top: 0; bottom: 0; pointer-events: none; background: repeating-linear-gradient(180deg, transparent 0 0.44em, color-mix(in srgb, black 34%, var(--banner)) 0.44em calc(0.44em + 0.22rem)); }
@keyframes mch-thud { 0% { translate: 0 0; } 22% { translate: 0 0.35rem; } 48% { translate: 0 -0.12rem; } 100% { translate: 0 0; } }
.mch-name { position: relative; font-size: clamp(2.2rem, min(21vw, calc(80vw / (var(--longest, 1) * var(--title-em-caps, 0.455)))), 12rem); line-height: var(--title-leading, 0.95); }
.mch-kind { margin-top: 0.7rem; font-family: var(--big); font-size: 1.35rem; text-transform: var(--title-case, uppercase); }
.mch-about { max-width: 32rem; margin-top: 0.35rem; font-size: 1.0625rem; line-height: 1.4; font-weight: 600; }

.mch-bar { position: sticky; top: 0; z-index: 20; background: var(--page-ink); color: var(--page); }
.mch-nav { max-width: 70rem; margin: 0 auto; gap: 1.5rem; padding: 0 1.15rem; }
.mch-nav-link { display: flex; align-items: center; height: 3.4rem; font-family: var(--big); font-size: 1.2rem; text-transform: var(--title-case, uppercase); }
.mch-nav-on { color: var(--page); box-shadow: inset 0 -0.4rem 0 var(--brand); }
.mch-nav-off { color: color-mix(in srgb, var(--page) 72%, var(--page-ink)); }

/* ——— Un rayon par catégorie, chacun son aplat ——— */
.mch-cat { --ink: var(--page-ink); --muted: var(--page-muted); position: relative; scroll-margin-top: 3.4rem; padding: 2.6rem 0 3.2rem; overflow: clip; }
.mch-cat:nth-child(3n + 2) { --ink: var(--second-ink); --muted: var(--second-ink); --t0: var(--brand); --t1: var(--page); --t2: var(--second-ink); --line: var(--second); background: var(--second); color: var(--second-ink); }
.mch-cat:nth-child(3n) { --ink: var(--banner-ink); --muted: var(--banner-ink); --t0: var(--second); --t1: var(--page); --t2: var(--page-ink); --line: var(--banner); background: var(--banner-fill); color: var(--banner-ink); }
.mch-cat-head { position: relative; display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; border-bottom: 0.5rem solid var(--ink); }
.mch-cat-name { padding-bottom: 0.15em; font-size: clamp(1.8rem, min(17vw, calc(64vw / (var(--longest, 1) * var(--title-em-caps, 0.455)))), 8rem); }
.mch-roll { flex: none; width: clamp(4.6rem, 20vw, 8rem); height: clamp(4.6rem, 20vw, 8rem); }
.mch-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.8rem 0.9rem; margin-top: 1.9rem; }
.mch-item { position: relative; display: flex; flex-direction: column; }
.mch-open { display: block; width: 100%; }
.mch-shot { position: relative; display: block; aspect-ratio: 1; overflow: hidden; background: color-mix(in srgb, var(--ink) 12%, transparent); }
.mch-shot img { display: block; width: 100%; height: 100%; object-fit: cover; }
.mch-open[data-soldout] .mch-shot { filter: grayscale(1); opacity: 0.75; }
.mch-tile { display: grid; place-items: center; background: var(--card); --t0: var(--brand); --t1: var(--second); --t2: var(--card-ink); --line: var(--card); }
.mch-tile .mch-produce { width: 72%; height: 72%; }
/* L'étiquette : un carton troué, pendu à sa ficelle. */
.mch-tag { position: absolute; left: 0.9rem; top: -0.9rem; z-index: 2; padding: 1.15rem 0.75rem 0.4rem; background: var(--second); color: var(--second-ink); font-family: var(--big); font-size: 1.35rem; line-height: 1.1; font-variant-numeric: tabular-nums; clip-path: polygon(0.8rem 0, calc(100% - 0.8rem) 0, 100% 0.8rem, 100% 100%, 0 100%, 0 0.8rem); transform-origin: 50% 0.5rem; }
.mch-tag::before { content: ""; position: absolute; left: 50%; top: 0.35rem; width: 0.55rem; height: 0.55rem; margin-left: -0.275rem; border-radius: 50%; background: var(--second-ink); }
.mch-cat:nth-child(3n + 2) .mch-tag { background: var(--page); color: var(--page-ink); }
.mch-cat:nth-child(3n + 2) .mch-tag::before { background: var(--page-ink); }
.mch-words { display: block; padding: 0.75rem 0 0.8rem; }
.mch-dish { display: block; font-family: var(--big); font-size: 1.5rem; line-height: 1.06; text-transform: var(--title-case, uppercase); overflow-wrap: anywhere; }
.mch-desc { display: block; margin-top: 0.35rem; color: var(--muted); font-size: 0.9375rem; line-height: 1.4; }
.mch .mch-add { width: 100%; height: 2.8rem; margin-top: auto; border-radius: 0; background: var(--ink); color: var(--page); }
.mch-cat:nth-child(3n + 2) .mch-add { color: var(--second); }
.mch-cat:nth-child(3n) .mch-add { color: var(--banner); }
.mch-grid > .mch-item:first-child { grid-column: 1 / -1; }
.mch-grid > .mch-item:first-child .mch-shot { aspect-ratio: 16 / 12; }
.mch-grid > .mch-item:first-child .mch-dish { font-size: clamp(2.2rem, 11vw, 3.6rem); }
.mch-grid > .mch-item:first-child .mch-tag { font-size: 2.1rem; padding: 1.4rem 1.1rem 0.5rem; }
.mch-grid > .mch-item:first-child .mch-tile .mch-produce { width: 60%; height: 80%; }
.mch-grid > .mch-item:last-child:nth-child(even) { grid-column: 1 / -1; }
.mch-grid > .mch-item:last-child:nth-child(even) .mch-shot { aspect-ratio: 16 / 10; }

.mch-foot { --t0: var(--second); --t1: var(--page); --t2: var(--page-ink); --line: var(--banner); position: relative; padding: 2.6rem 0 8rem; background: var(--banner-fill); color: var(--banner-ink); border-top: 0.5rem solid color-mix(in srgb, black 34%, var(--banner)); }
.mch-foot-name { font-size: clamp(3rem, 15vw, 8rem); }
.mch-facts { margin-top: 0.8rem; font-size: 1.0625rem; font-weight: 600; line-height: 1.5; }
.mch-contact { margin-top: 1.4rem; }
.mch-contact a { min-height: 3rem; padding: 0 1.1rem; background: var(--banner-ink); color: var(--banner); font-weight: 800; }
.mch-by { margin-top: 1.8rem; }
/* Le produit qui tombe dans le panier à chaque ajout. */
.mch-drop { position: fixed; z-index: 60; width: 3.6rem; height: 3.6rem; margin: -1.8rem 0 0 -1.8rem; pointer-events: none; --t0: var(--brand); --t1: var(--second); --t2: var(--page-ink); --line: var(--page); }
@media (min-width: 48rem) {
  .mch-in, .mch-nav { padding-inline: 2.5rem; }
  .mch-top { padding: 1.2rem 2.5rem; }
  .mch-fall:nth-child(n) { display: block; width: calc(var(--s) * 1.5); height: calc(var(--s) * 1.5); margin-left: calc(var(--s) * -0.75); }
  .mch-name { font-size: clamp(3rem, min(13vw, calc(78vw / (var(--longest, 1) * var(--title-em-caps, 0.455)))), 13rem); }
  .mch-grid { grid-template-columns: repeat(4, 1fr); gap: 2.4rem 1.4rem; }
  .mch-grid > .mch-item:first-child { grid-column: span 2; grid-row: span 2; }
  .mch-grid > .mch-item:first-child .mch-shot { aspect-ratio: 1; }
  .mch-grid > .mch-item:last-child:nth-child(even) { grid-column: auto; }
  .mch-grid > .mch-item:last-child:nth-child(even) .mch-shot { aspect-ratio: 1; }
  /* Pas de trou à droite : trois articles s'étirent en hauteur, un article seul sur sa ligne en largeur. */
  .mch-grid > .mch-item:last-child:nth-child(4) { grid-column: span 2; }
  .mch-grid > .mch-item:last-child:nth-child(4) .mch-shot { aspect-ratio: 2 / 1; }
  .mch-grid[data-three] > .mch-item { grid-row: span 2; }
  .mch-grid[data-three] > .mch-item:not(:first-child) .mch-shot { aspect-ratio: 1 / 2; }
  .mch-grid > .mch-item:last-child:nth-child(4n + 6) { grid-column: 1 / -1; }
  .mch-grid > .mch-item:last-child:nth-child(4n + 6) .mch-shot { aspect-ratio: 3 / 1; }
  .mch-grid[data-two] { grid-template-columns: 1fr 1fr; }
  .mch-grid[data-two] > .mch-item:first-child { grid-column: auto; grid-row: auto; }
  .mch-grid[data-two] > .mch-item .mch-shot { aspect-ratio: 16 / 11 !important; }
}
@media (prefers-reduced-motion: reduce) { .mch * { animation: none !important; } }
`;
