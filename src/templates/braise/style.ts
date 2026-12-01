import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [{ family: "Alfa Slab One", file: "alfa-slab-one-400.woff2" }];

/*
 * Braise : le gril. Des aplats francs et des objets dessinés (la grille, la
 * brochette, le drapeau de prix, la planche). Ni lueur, ni dégradé d'office :
 * toutes les couleurs viennent de l'apparence du gérant.
 */
export const STYLE = css`
.brs {
  --slab: var(--title-font, "Alfa Slab One"), Georgia, serif;
  position: relative; isolation: isolate; min-height: 100dvh; padding-bottom: 7rem; overflow-x: clip;
  background: var(--page); color: var(--page-ink);
  font-family: var(--text-font, var(--font-hanken)), system-ui, sans-serif; font-synthesis: none;
}
/* Le fond reste en place pendant qu'on fait défiler : si le gérant choisit un dégradé, on le voit en entier. */
.brs-ground { position: sticky; top: 0; z-index: -2; height: 100lvh; margin-bottom: -100lvh; background: var(--page-fill); pointer-events: none; }
.brs-slab { font-family: var(--slab); font-weight: 400; line-height: var(--title-leading, 1); letter-spacing: var(--title-tracking, -0.01em); overflow-wrap: anywhere; text-wrap: balance; }

/* ——— Le haut : la photo partout, la grille dessus ——— */
.brs-hero { position: relative; isolation: isolate; overflow: clip; background: var(--banner-fill); color: var(--banner-ink); }
.brs-hero[data-cover] .brs-over { min-height: min(calc(var(--screen, 100svh) * 0.92), 54rem); }
.brs-in { width: 100%; max-width: 70rem; margin: 0 auto; }
.brs-over { position: relative; z-index: 2; display: flex; flex-direction: column; justify-content: space-between; gap: 3rem; padding: 1rem 1.15rem 2.25rem; }
.brs-scene { position: absolute; inset: 0; z-index: 0; }
.brs-cover { position: absolute; inset: 0; overflow: hidden; }
.brs-cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
/* Un voile de la couleur du bandeau, plus dense en bas : le nom se lit sur n'importe quelle photo. */
.brs-veil { position: absolute; inset: 0; background: var(--banner-fill); mask-image: linear-gradient(to top, rgb(0 0 0 / 0.94) 12%, rgb(0 0 0 / 0.86) 34%, rgb(0 0 0 / 0.34) 64%, rgb(0 0 0 / 0.16) 82%, rgb(0 0 0 / 0.4)); }
.brs-top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 2.75rem; font-size: 0.9375rem; }
.brs-logo { width: 3rem; height: 3rem; object-fit: cover; border-radius: 0.3rem; }
.brs-top-right { display: flex; align-items: center; gap: 0.6rem; margin-left: auto; }
.brs-table, .brs-lang { display: inline-flex; align-items: center; height: auto; min-height: 2.5rem; line-height: 1.15; padding: 0.3rem 0.9rem; border-radius: 0.3rem; background: var(--banner); color: var(--banner-ink); font-weight: 700; }
.brs-name { font-size: clamp(2rem, min(15.5vw, calc(88vw / (var(--longest, 1) * var(--title-em, 0.59)))), 8rem); line-height: var(--title-leading, 0.95); }
/* Chaque mot est marqué d'un coup, comme au fer. */
.brs-word { display: inline-block; animation: brs-stamp 0.34s cubic-bezier(0.2, 0.9, 0.3, 1.2) calc(var(--i) * 130ms + 80ms) backwards; transform-origin: 20% 80%; }
@keyframes brs-stamp { from { opacity: 0; scale: 1.28; } }
.brs-kind { margin-top: 0.75rem; font-size: 1.0625rem; font-weight: 700; color: var(--banner-brand); }
.brs-about { max-width: 34rem; margin-top: 0.4rem; font-size: 1.0625rem; line-height: 1.45; color: var(--banner-muted); }

/* La grille couvre toute la photo, puis se lève à l'arrivée. */
.brs-grate {
  --rod: 0.45rem; --gap: 1.75rem;
  position: absolute; inset: -2% 0; pointer-events: none;
  background:
    linear-gradient(var(--banner-ink) 0 0) 0 9% / 100% 0.6rem no-repeat,
    linear-gradient(var(--banner-ink) 0 0) 0 91% / 100% 0.6rem no-repeat,
    repeating-linear-gradient(90deg, transparent 0 var(--gap), var(--banner-ink) var(--gap) calc(var(--gap) + var(--rod)));
  translate: 0 -104%; animation: brs-lift 1.7s cubic-bezier(0.7, 0, 0.22, 1) 0.45s backwards;
}
@keyframes brs-lift { from { translate: 0 0; } 20% { translate: 0 2%; } }

/* ——— Les catégories : du texte, et un trait épais sous celle qu'on lit ——— */
.brs-bar { position: sticky; top: 0; z-index: 20; background: var(--page); border-bottom: 2px solid var(--page-ink); }
.brs-nav { max-width: 72.3rem; margin: 0 auto; gap: 1.6rem; padding: 0 1.15rem; }
.brs-nav-link { display: flex; align-items: center; height: 3.25rem; font-size: 1.0625rem; font-weight: 600; border-bottom: 0.34rem solid transparent; margin-bottom: -2px; }
.brs-nav-on { color: var(--page-ink); border-bottom-color: var(--brand); font-weight: 800; }
.brs-nav-off { color: var(--page-muted); }

.brs-main { max-width: 72.3rem; margin: 0 auto; padding: 0 1.15rem; }
.brs-cat { scroll-margin-top: 3.5rem; padding-top: 2.75rem; }

/* La brochette : le nom de la catégorie enfilé sur la pique, entre deux morceaux. */
.brs-skewer { position: relative; display: flex; align-items: center; min-height: 3.4rem; padding-left: 1.6rem; }
.brs-pick { position: absolute; left: 0; right: 0; top: 50%; height: 0.24rem; margin-top: -0.12rem; background: var(--page-ink); transform-origin: left; }
.brs-pick::before { content: ""; position: absolute; left: 0; top: 50%; width: 1.15rem; height: 1.15rem; margin-top: -0.575rem; border: 0.24rem solid var(--page-ink); border-radius: 50%; background: var(--page); }
.brs-pick::after { content: ""; position: absolute; right: -0.1rem; top: 50%; border: 0.42rem solid transparent; border-left: 0.95rem solid var(--page-ink); border-right: 0; translate: 0 -50%; }
.brs-piece { position: relative; flex: none; }
.brs-cat-name { max-width: calc(100% - 6.5rem); flex: 0 1 auto; padding: 0.55rem 1rem 0.6rem; border-radius: 0.5rem; background: var(--button-fill); color: var(--button-ink); font-size: clamp(1.5rem, 6.4vw, 2.5rem); line-height: var(--title-leading, 1.02); }
.brs-onion { width: 1.5rem; height: 2.5rem; margin-left: 0.3rem; border-radius: 45% 55% 50% 50% / 50%; background: var(--second); }
.brs-pepper { width: 1.15rem; height: 2.2rem; margin-left: 0.3rem; border-radius: 0.3rem 0.55rem 0.4rem 0.5rem; background: var(--page-ink); }

/* ——— Les plats ——— */
.brs-dish { position: relative; }
.brs-open { display: block; width: 100%; }
.brs-shot { position: relative; display: block; overflow: hidden; background: color-mix(in srgb, var(--page-ink) 10%, var(--page)); }
.brs-shot img { display: block; width: 100%; height: 100%; object-fit: cover; }
.brs-open[data-soldout] .brs-shot img { filter: grayscale(1) brightness(0.85); }
.brs-off { position: absolute; left: 0; bottom: 0; padding: 0.3rem 0.8rem; background: var(--page-ink); color: var(--page); font-size: 0.875rem; font-weight: 700; }
.brs-text { display: block; padding: 0.75rem 0 0; }
.brs-item { display: block; font-family: var(--slab); font-weight: 400; font-size: 1.0625rem; line-height: 1.18; overflow-wrap: anywhere; }
.brs-desc { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; margin-top: 0.3rem; color: var(--page-muted); font-size: 0.9375rem; line-height: 1.4; }
/* Le drapeau : le prix, planté dans le plat. */
.brs-flag { position: absolute; right: 1rem; bottom: 0; display: flex; align-items: flex-start; height: 4.6rem; transform-origin: 100% 100%; pointer-events: none; }
.brs-flag::after { content: ""; width: 0.22rem; height: 100%; background: var(--card-ink); border-radius: 0.11rem; box-shadow: 0 0 0 1px var(--card); }
.brs-cloth {
  padding: 0.3rem 0.7rem 0.35rem 1.15rem; background: var(--button-fill); color: var(--button-ink);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 0.55rem 50%);
  font-family: var(--slab); font-size: 1rem; line-height: 1.25; font-variant-numeric: tabular-nums; white-space: nowrap;
}
.brs .brs-add { width: 2.75rem; height: 2.75rem; border-radius: 0.4rem; }
.brs .brs-add > span { border-radius: 0.3rem; }

/* Le plat à la une : sa photo va d'un bord à l'autre de l'écran. */
.brs-first { margin-top: 1.25rem; }
.brs-first .brs-shot { margin: 0 -1.15rem; aspect-ratio: 4 / 3; }
.brs-first .brs-text { padding: 1rem 4.5rem 0 0; }
.brs-first .brs-item { font-size: clamp(1.75rem, 7.6vw, 2.75rem); line-height: 1.05; }
.brs-first .brs-desc { margin-top: 0.5rem; font-size: 1.0625rem; }
.brs-first .brs-flag { right: 1.5rem; height: 6.5rem; }
.brs-first .brs-cloth { padding: 0.4rem 0.95rem 0.45rem 1.5rem; font-size: 1.5rem; }
.brs .brs-first .brs-add { position: absolute; right: 0; bottom: 0; width: 3.4rem; height: 3.4rem; }

.brs-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.75rem 0.9rem; margin-top: 1.9rem; padding-top: 1.9rem; border-top: 2px solid var(--page-line); }
.brs-grid .brs-shot { aspect-ratio: 1; }
.brs-grid .brs-dish { display: flex; flex-direction: column; }
.brs-grid .brs-add { margin-top: 0.7rem; }
/* Nombre impair : le dernier prend toute la largeur, sa photo à gauche. */
.brs-grid > .brs-dish:last-child:nth-child(odd) { grid-column: 1 / -1; }
.brs-grid > .brs-dish:last-child:nth-child(odd) .brs-open { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem; align-items: start; }
.brs-grid > .brs-dish:last-child:nth-child(odd) .brs-text { padding: 0 0 3.5rem; }
.brs .brs-grid > .brs-dish:last-child:nth-child(odd) .brs-add { position: absolute; left: calc(50% + 0.45rem); bottom: 0; }

/* Un plat sans photo : une tuile de couleur, son nom en grand. */
.brs-shot[data-tile] { container-type: inline-size; background: var(--banner-fill); color: var(--banner-ink); }
.brs-grid > .brs-dish:nth-child(3n) .brs-shot[data-tile] { background: var(--second); color: var(--second-ink); }
.brs-grid > .brs-dish:nth-child(3n + 1) .brs-shot[data-tile] { background: var(--button-fill); color: var(--button-ink); }
.brs-tile { position: absolute; inset: 0; display: block; padding: 0.75rem 0.75rem 4.4rem; overflow: hidden; font-family: var(--slab); font-size: clamp(0.95rem, min(15.5cqw, calc(86cqw / (var(--longest, 1) * var(--title-em, 0.59)))), 3rem); line-height: 1.02; letter-spacing: -0.01em; overflow-wrap: anywhere; }
.brs-open[data-soldout] .brs-shot[data-tile] { filter: grayscale(1); opacity: 0.75; }
/* Sur une tuile, le drapeau prend les couleurs du papier : il se détache toujours. */
.brs-shot[data-tile] .brs-cloth { background: var(--page); color: var(--page-ink); }
.brs-shot[data-tile] .brs-flag::after { background: currentColor; box-shadow: none; }

/* ——— Le bas : la grille refermée ——— */
.brs-foot { margin-top: 4rem; background: var(--banner-fill); color: var(--banner-ink); padding: 0 1.15rem 2.5rem; }
.brs-foot::before { content: ""; display: block; height: 1.5rem; margin: 0 -1.15rem 2rem; background: repeating-linear-gradient(90deg, var(--page) 0 1.15rem, transparent 1.15rem 1.5rem); }
.brs-foot-name { font-size: clamp(2.25rem, 10vw, 4.5rem); }
.brs-facts { display: grid; gap: 0.9rem; margin-top: 1.4rem; font-size: 1.0625rem; line-height: 1.45; }
.brs-facts dt { font-weight: 700; color: var(--banner-brand); }
.brs-contact { margin-top: 1.5rem; gap: 0.75rem; }
.brs-contact a { min-height: 3rem; padding: 0 1.1rem; border: 2px solid var(--banner-ink); border-radius: 0.4rem; font-weight: 700; }
.brs-by { margin-top: 2rem; color: var(--banner-muted); }

@media (hover: hover) { .brs-contact a:hover { background: var(--banner-ink); color: var(--banner); } }
@media (min-width: 40rem) {
  .brs-over { padding: 1.5rem 2.5rem 3.5rem; }
  .brs-grate { --rod: 0.7rem; --gap: 3.1rem; }
  .brs-nav, .brs-main { padding-inline: 2.5rem; }
  .brs-grid { grid-template-columns: repeat(3, 1fr); gap: 2.25rem 1.4rem; }
  .brs-grid > .brs-dish:last-child:nth-child(odd) { grid-column: auto; }
  .brs-grid > .brs-dish:last-child:nth-child(odd) .brs-open { display: block; }
  .brs-grid > .brs-dish:last-child:nth-child(odd) .brs-text { padding: 0.75rem 0 0; }
  .brs .brs-grid > .brs-dish:last-child:nth-child(odd) .brs-add { position: static; }
  .brs-first .brs-shot { margin: 0; }
  .brs-foot { padding: 0 2.5rem 3rem; }
  .brs-foot::before { margin-inline: -2.5rem; }
  .brs-facts { grid-template-columns: 1fr 1fr; }
}
@media (min-width: 60rem) {
  .brs-head { max-width: 46rem; }
  .brs-first .brs-open { display: grid; grid-template-columns: 1.7fr 1fr; gap: 2.5rem; align-items: end; }
  .brs-first .brs-shot { aspect-ratio: auto; height: 27rem; }
  .brs-first .brs-text { padding: 0 0 5rem; }
  .brs .brs-first .brs-add { right: auto; left: calc((100% - 2.5rem) * 0.63 + 2.5rem); }
  .brs-cat:nth-child(even) .brs-first .brs-open { grid-template-columns: 1fr 1.7fr; }
  .brs-cat:nth-child(even) .brs-first .brs-shot { order: 2; }
  .brs .brs-cat:nth-child(even) .brs-first .brs-add { left: 0; }
  .brs-grid { grid-template-columns: repeat(var(--cols, 4), 1fr); }
  .brs .brs-grid[data-wide] > .brs-dish .brs-open { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; align-items: start; }
  .brs .brs-grid[data-wide] > .brs-dish .brs-shot { aspect-ratio: auto; height: 17rem; }
  .brs .brs-grid[data-wide] > .brs-dish .brs-text { padding: 0 0 4rem; }
  .brs .brs-grid[data-wide] > .brs-dish .brs-item { font-size: 1.5rem; }
  .brs .brs-grid[data-wide] > .brs-dish .brs-add { position: absolute; left: calc(50% + 0.75rem); bottom: 0; margin: 0; }
}
@media (prefers-reduced-motion: reduce) { .brs *, .brs *::before, .brs *::after { animation: none !important; transition: none !important; } }
`;
