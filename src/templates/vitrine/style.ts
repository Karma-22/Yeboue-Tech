import { css, type FontFile } from "../kit/style";

export const FONTS: FontFile[] = [{ family: "Playfair Display", file: "playfair-display-var.woff2", weight: "400 900" }];

/*
 * Vitrine : la devanture. Le bandeau est le bois peint de la boutique, la page
 * est le mur autour, la seconde couleur est la dorure des lettres et des
 * filets. Les plats sont derrière la vitre, en plein écran.
 */
export const STYLE = css`
.vit {
  --gilt: var(--title-font, "Playfair Display"), Georgia, serif;
  position: relative; isolation: isolate; height: var(--screen, 100dvh); overflow: hidden;
  background: var(--page); color: var(--banner-ink); font-family: var(--text-font, var(--font-hanken)), system-ui, sans-serif; font-synthesis: none;
}
.vit-wall { position: absolute; inset: 0; z-index: -1; background: repeating-linear-gradient(0deg, color-mix(in srgb, var(--page-ink) 13%, transparent) 0 2px, transparent 2px 2.6rem), repeating-linear-gradient(90deg, color-mix(in srgb, var(--page-ink) 8%, transparent) 0 2px, transparent 2px 6.4rem), var(--page-fill); }
.vit-title { font-family: var(--gilt); font-weight: 800; line-height: var(--title-leading, 1); letter-spacing: var(--title-tracking, -0.015em); overflow-wrap: anywhere; text-wrap: balance; }

/* ——— La devanture : le bandeau au nom du lieu, les montants, la vitre ——— */
.vit-shop { position: relative; display: flex; flex-direction: column; width: 100%; max-width: 82rem; height: 100%; margin: 0 auto; background: var(--banner-fill); }
.vit-fascia { display: flex; align-items: center; gap: 0.9rem; min-height: 3.6rem; padding: 0 1rem; box-shadow: inset 0 -0.35rem 0 -0.2rem var(--second); }
.vit-logo { flex: none; width: 2.4rem; height: 2.4rem; object-fit: cover; }
.vit-sign { flex: 1 1 6rem; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 1.3rem; }
.vit-table { flex: 0 1 auto; min-width: 0; max-width: 42%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; padding: 0.3rem 0.65rem; background: var(--second); color: var(--second-ink); font-weight: 700; font-size: 0.9375rem; }
.vit-lang { flex: none; height: 2.2rem; padding: 0; text-decoration: underline; text-underline-offset: 0.25em; }
.vit-glass { position: relative; flex: 1; min-height: 0; margin: 0 0.55rem 0.55rem; overflow: hidden; outline: 2px solid var(--second); outline-offset: -2px; }
.vit-scroll { position: absolute; inset: 2px; overflow-y: auto; scroll-snap-type: y mandatory; overscroll-behavior-y: contain; scrollbar-width: none; }
.vit-scroll::-webkit-scrollbar { display: none; }
.vit-pane { position: relative; height: 100%; scroll-snap-align: start; scroll-snap-stop: always; overflow: hidden; background: var(--banner-fill); }
.vit-photo { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: cover; }

/* ——— L'entrée : le nom peint sur la vitre, le rideau de fer, l'écriteau ——— */
.vit-tint { position: absolute; inset: 0; background: var(--banner-fill); opacity: 0.66; }
.vit-front { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.9rem; padding: 1.5rem 1.2rem 9.5rem; text-align: center; }
.vit-name { font-size: clamp(2.2rem, min(16vw, calc(82vw / (var(--longest, 1) * var(--title-em, 0.516)))), 9rem); font-weight: 900; line-height: var(--title-leading, 0.96); }
.vit-letter { display: inline-block; animation: vit-paint 0.55s cubic-bezier(0.4, 0, 0.2, 1) calc(var(--i) * 70ms + 1150ms) backwards; }
@keyframes vit-paint { from { clip-path: inset(-20% 100% -20% 0); color: var(--second); } 60% { color: var(--second); } to { clip-path: inset(-20% -20% -20% -20%); } }
.vit-flourish { width: min(70%, 18rem); height: 1.6rem; overflow: visible; }
.vit-flourish path { fill: none; stroke: var(--second); stroke-width: 3; stroke-linecap: round; stroke-dasharray: 1; animation: vit-draw 1.3s ease-in-out 1.9s backwards; }
@keyframes vit-draw { from { stroke-dashoffset: 1; } }
.vit-kind { font-weight: 700; font-size: 1.125rem; }
.vit-about { max-width: 30rem; font-size: 1.0625rem; line-height: 1.45; }
/* L'écriteau : il pend derrière la vitre, et se retourne. */
.vit-hang { position: absolute; left: 50%; bottom: 1.6rem; width: 12.5rem; margin-left: -6.25rem; transform-origin: 50% -3rem; perspective: 700px; animation: vit-swing 2.8s ease-in-out 1.3s backwards; }
@keyframes vit-swing { 0% { rotate: 14deg; } 22% { rotate: -10deg; } 44% { rotate: 6deg; } 66% { rotate: -3deg; } 84% { rotate: 1deg; } }
.vit-cord { display: block; width: 7rem; height: 3rem; margin: 0 auto; overflow: visible; }
.vit-cord path { fill: none; stroke: var(--second); stroke-width: 2.5; }
.vit-cord circle { fill: var(--second); }
.vit-board { display: block; padding: 0.85rem 0.9rem; background: var(--card); color: var(--card-ink); box-shadow: inset 0 0 0 3px var(--card), inset 0 0 0 5px var(--second); animation: vit-flip 1s cubic-bezier(0.4, 0, 0.2, 1) 1.5s backwards; }
@keyframes vit-flip { from { transform: rotateY(-91deg); } }
.vit-board b { display: block; font-family: var(--gilt); font-weight: 900; font-size: 1.5rem; line-height: 1.1; }
.vit-board small { display: block; margin-top: 0.15rem; font-size: 0.875rem; color: var(--card-muted); }
/* Le rideau de fer, qui remonte dans son coffre. */
.vit-shutter { position: absolute; inset: 0; z-index: 3; pointer-events: none; background: repeating-linear-gradient(180deg, color-mix(in srgb, black 30%, var(--banner)) 0 3px, color-mix(in srgb, var(--banner-ink) 24%, var(--banner)) 3px 6px, var(--banner) 6px 2.1rem); border-bottom: 0.9rem solid var(--second); translate: 0 -101%; animation: vit-up 1.5s cubic-bezier(0.65, 0, 0.2, 1) 0.3s backwards; }
@keyframes vit-up { from { translate: 0 0; } }

/* ——— Un rayon : on feuillette les plats derrière la vitre ——— */
.vit-top { padding: 0.75rem 0.85rem 0.7rem; background: var(--banner-fill); }
.vit-cat-name { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; margin-bottom: 0.55rem; font-size: 1.6rem; }
.vit-count { font-family: var(--text-font, var(--font-hanken)), sans-serif; font-size: 0.9375rem; font-weight: 600; letter-spacing: 0; color: var(--banner-muted); }
.vit-mark { flex: 1; height: 0.3rem; background: color-mix(in srgb, var(--banner-ink) 26%, var(--banner)); }
.vit-done { background: var(--second); }
.vit-arrow { top: 42%; width: 3.2rem; height: 3.2rem; background: var(--card); color: var(--card-ink); }
.vit-previous { left: 0.9rem; }
.vit-next { right: 0.9rem; }
/* Sans photo : une cloche de verre, et la lettre dessous. */
.vit-dome { position: absolute; inset: 0; display: grid; place-items: center; padding: 5.5rem 1rem 15rem; background: var(--second); }
.vit-cat:nth-child(even) .vit-dome { background: var(--button-fill); --ink: var(--button-ink); }
.vit-dome svg { width: min(100%, 24rem); height: 100%; max-height: 24rem; }
.vit-dome path { fill: none; stroke: var(--ink, var(--second-ink)); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
.vit-dome .vit-base { fill: var(--ink, var(--second-ink)); }
.vit-dome text { fill: var(--ink, var(--second-ink)); font: 900 150px var(--gilt); text-anchor: middle; }
/* Le store : ses lames s'ouvrent quand le plat arrive. Sans JavaScript, il n'existe pas. */
.vit-blind { display: none; position: absolute; inset: 0; pointer-events: none; }
.vit[data-live] .vit-blind { display: block; }
.vit-slat { position: absolute; left: 0; right: 0; top: calc(var(--i) * 12.5%); height: 12.6%; background: var(--banner); box-shadow: inset 0 2px 0 color-mix(in srgb, var(--banner-ink) 18%, var(--banner)); transform: perspective(600px) rotateX(0deg) scaleY(1); transform-origin: 50% 0; transition: transform 0.55s cubic-bezier(0.5, 0, 0.2, 1) calc(var(--i) * 45ms); }
.vit-cat[data-in] [data-active] .vit-slat { transform: perspective(600px) rotateX(-70deg) scaleY(0); }
/* Le chevalet : le nom et le prix, sur un carton plein. */
.vit-easel { position: absolute; left: 0.9rem; right: 0.9rem; bottom: 5.6rem; padding: 1.1rem 1.1rem 1.2rem; background: var(--card); color: var(--card-ink); box-shadow: inset 0 0 0 4px var(--card), inset 0 0 0 5.5px var(--second); transition: translate 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) 0.15s; }
.vit[data-live] .vit-easel { translate: 0 130%; }
.vit[data-live] .vit-cat[data-in] [data-active] .vit-easel { translate: 0 0; }
.vit-open { display: block; width: 100%; padding-right: 3.6rem; }
.vit-item { display: block; font-family: var(--gilt); font-weight: 800; font-size: clamp(1.8rem, 7.6vw, 2.5rem); line-height: 1.04; letter-spacing: -0.01em; overflow-wrap: anywhere; }
.vit-desc { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; margin-top: 0.35rem; color: var(--card-muted); line-height: 1.4; }
.vit-price { display: block; margin-top: 0.5rem; font-family: var(--gilt); font-weight: 900; font-size: 1.5rem; color: var(--card-brand); font-variant-numeric: tabular-nums; }
.vit .vit-add { position: absolute; right: 1.1rem; bottom: 1.2rem; width: 3.2rem; height: 3.2rem; border-radius: 0; }
.vit-sold .vit-photo { filter: grayscale(1) brightness(0.8); }

.vit-bye { display: flex; flex-direction: column; justify-content: center; padding: 1.5rem 1.5rem 7rem; background: var(--banner-fill); }
.vit-bye-title { font-size: clamp(2.8rem, 12vw, 5.5rem); }
.vit-facts { margin-top: 1.2rem; font-size: 1.0625rem; line-height: 1.55; color: var(--banner-muted); }
.vit-contact { margin-top: 1.6rem; }
.vit-contact a { min-height: 3rem; padding: 0 1.1rem; background: var(--second); color: var(--second-ink); font-weight: 700; }
.vit-by { margin-top: 2rem; color: var(--banner-muted); }
@media (max-width: 47.99rem) { .vit-fascia:has(.vit-lang):has(.vit-table) .vit-logo { display: none; } }
@media (min-width: 48rem) {
  .vit-fascia { min-height: 4.6rem; padding: 0 1.6rem; }
  .vit-sign { font-size: 2rem; }
  .vit-glass { margin: 0 1.1rem 1.1rem; }
  .vit-top { padding: 0.9rem 1.6rem; }
  .vit-cat-name { font-size: 2.2rem; }
  .vit-easel { left: 2rem; right: auto; bottom: 2rem; width: min(30rem, calc(100% - 4rem)); padding: 1.6rem 1.7rem; }
  .vit .vit-add { right: 1.7rem; bottom: 1.6rem; }
  .vit-arrow { top: auto; bottom: 2rem; width: 3.6rem; height: 3.6rem; }
  .vit-previous { left: auto; right: 6.2rem; }
  .vit-next { right: 2rem; }
  .vit-front { padding-bottom: 11rem; }
  .vit-bye { padding-inline: 4rem; }
}
@media (prefers-reduced-motion: reduce) { .vit * { animation: none !important; transition: none !important; } }
`;
