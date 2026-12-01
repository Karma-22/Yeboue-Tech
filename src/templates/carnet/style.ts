import { css } from "../kit/style";

/*
 * Carnet : le ticket de caisse. Le papier est la couleur des cartes, l'encre
 * celle de leur texte, la couleur principale n'est qu'un coup de tampon. Il
 * sort de l'imprimante à l'arrivée, par à-coups (crn-print).
 */
export const STYLE = css`
.crn {
  --tape: var(--title-font, var(--font-mono)), ui-monospace, monospace;
  --dash: color-mix(in srgb, var(--card-ink) 50%, transparent);
  position: relative; isolation: isolate; min-height: 100dvh; padding-bottom: 7rem; overflow-x: clip;
  background: var(--page); color: var(--card-ink); font-family: var(--text-font, var(--font-mono)), ui-monospace, monospace; font-synthesis: none;
}
.crn-ground { position: sticky; top: 0; z-index: -2; height: 100lvh; margin-bottom: -100lvh; background: var(--page-fill); pointer-events: none; }
.crn-shop { width: 100%; max-width: 28rem; margin: 0 auto; padding: 0 0.6rem; }
.crn-title { font-family: var(--tape); font-weight: 800; letter-spacing: var(--title-tracking, 0.06em); line-height: var(--title-leading, 1.1); text-transform: var(--title-case, uppercase); overflow-wrap: anywhere; }

/* ——— L'imprimante : son capot, ses touches, sa lame à dents de scie ——— */
.crn-machine { position: relative; z-index: 3; height: 4.4rem; border-radius: 0 0 0.9rem 0.9rem; background: var(--banner-fill); color: var(--banner-ink); }
.crn-machine::before { content: ""; position: absolute; left: 1.1rem; right: 1.1rem; bottom: 0.85rem; height: 0.5rem; border-radius: 0.25rem; background: color-mix(in srgb, black 55%, var(--banner)); }
.crn-machine::after { content: ""; position: absolute; left: 1.1rem; right: 1.1rem; bottom: 0.45rem; height: 0.45rem; background: conic-gradient(from 135deg at 50% 0, color-mix(in srgb, var(--banner-ink) 62%, var(--banner)) 25%, transparent 0) 0 0 / 0.7rem 100%; }
.crn-brand { position: absolute; left: 1.2rem; top: 0.75rem; max-width: 60%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 0.875rem; font-weight: 700; }
.crn-keys { position: absolute; right: 1.2rem; top: 0.8rem; display: flex; gap: 0.4rem; }
.crn-key { width: 2.1rem; height: 1.05rem; border-radius: 0.2rem; background: color-mix(in srgb, var(--banner-ink) 24%, var(--banner)); box-shadow: inset 0 -0.18rem 0 rgb(0 0 0 / 0.25); }
.crn-key:last-child { background: var(--brand); }

.crn-feed { position: relative; margin: -0.95rem 1.1rem 0; overflow: clip; z-index: 4; }
.crn-print { animation: crn-print 2400ms steps(30, end) 250ms both; }
@keyframes crn-print { from { transform: translateY(-100svh); } }
.crn-paper { position: relative; padding: 2.4rem 1.15rem 1.8rem; background: var(--card); }
/* Le bas du ticket, déchiré sur la lame. */
.crn-torn { height: 0.55rem; background: conic-gradient(from 135deg at 50% 0, var(--card) 25%, transparent 0) 0 0 / 0.8rem 100%; }
.crn-head { text-align: center; }
.crn-logo { width: 3.6rem; height: 3.6rem; margin: 0 auto 0.75rem; object-fit: cover; }
.crn-name { font-size: clamp(1.2rem, min(9.2vw, calc(74vw / (var(--longest, 1) * var(--title-em-caps, 0.66)))), 2.6rem); }
.crn-lines { margin-top: 0.6rem; font-size: 0.875rem; line-height: 1.5; text-transform: var(--title-case, uppercase); }
.crn-shot { display: block; width: 100%; object-fit: cover; }
.crn-cover { aspect-ratio: 16 / 10; margin-top: 1.1rem; }
.crn-about { margin-top: 1rem; font-size: 0.9375rem; line-height: 1.5; color: var(--card-muted); text-align: left; }
.crn-rule { margin: 1rem 0; border-top: 2px dashed var(--dash); }
.crn-table { display: flex; justify-content: space-between; gap: 1rem; font-weight: 800; font-size: 0.9375rem; text-transform: var(--title-case, uppercase); }
/* Le coup de tampon : la seule couleur du ticket. Il tombe quand l'impression est finie. */
.crn-stamp { width: fit-content; margin: 0.9rem 0 0 auto; padding: 0.15rem 0.6rem; border: 3px solid var(--card-brand); color: var(--card-brand); font-family: var(--tape); font-weight: 800; font-size: 1.05rem; text-transform: var(--title-case, uppercase); rotate: -7deg; animation: crn-stamp 0.32s cubic-bezier(0.5, 0, 0.9, 0.4) 2.75s backwards; }
@keyframes crn-stamp { from { opacity: 0; scale: 2.6; rotate: -22deg; } }

.crn-bar { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; margin: 1.2rem -1.15rem 0; padding: 0 0.7rem; border-block: 2px dashed var(--dash); background: var(--card); }
.crn-nav { flex: 1; min-width: 0; gap: 0.2rem; padding: 0.4rem 0; }
.crn-nav-link { display: flex; align-items: center; height: 2.3rem; padding: 0 0.65rem; font-size: 0.9375rem; font-weight: 800; text-transform: var(--title-case, uppercase); }
.crn-nav-on { background: var(--card-ink); color: var(--card); }
.crn-lang { flex: none; height: 2.2rem; border: 2px solid var(--card-ink); font-weight: 800; }

.crn-cat { scroll-margin-top: 3.6rem; padding-top: 1.6rem; }
.crn-cat + .crn-cat { margin-top: 1.6rem; border-top: 2px dashed var(--dash); }
.crn-cat-head { display: flex; align-items: center; gap: 0.6rem; }
.crn-cat-name { font-size: 1.5rem; }
.crn-cat-head::before, .crn-cat-head::after { content: ""; height: 0.5rem; border-block: 2px solid currentColor; }
.crn-cat-head::before { width: 1rem; flex: none; }
.crn-cat-head::after { flex: 1; min-width: 1rem; }
.crn-list { margin-top: 0.6rem; }
.crn-row { position: relative; display: flex; align-items: center; gap: 0.6rem; padding: 0.55rem 0; }
.crn-open { display: flex; align-items: center; gap: 0.8rem; flex: 1; min-width: 0; }
.crn-open .crn-shot { flex: none; width: 4.4rem; height: 4.4rem; }
.crn-text { flex: 1; min-width: 0; }
.crn-line { display: flex; align-items: baseline; gap: 0.35rem; font-weight: 800; }
.crn-dots { flex: 1; min-width: 0.6rem; border-bottom: 2px dotted var(--dash); }
.crn-sum { font-variant-numeric: tabular-nums; white-space: nowrap; }
.crn-desc { display: block; margin-top: 0.15rem; font-size: 0.875rem; line-height: 1.4; color: var(--card-muted); }
.crn-open[data-soldout] { color: var(--card-muted); }
.crn-open[data-soldout] .crn-item { text-decoration: line-through; }
.crn-open[data-soldout] .crn-shot { filter: grayscale(1); opacity: 0.6; }
.crn .crn-add { width: 2.5rem; height: 2.5rem; border-radius: 0; background: var(--card-ink); color: var(--card); }
/* La photo de tête d'une rubrique, imprimée sur toute la largeur du ticket. */
.crn-big { display: block; padding-top: 0.9rem; }
.crn-big .crn-open { display: block; }
.crn-big .crn-open .crn-shot { width: 100%; height: auto; aspect-ratio: 16 / 11; }
.crn-big .crn-text { display: block; padding: 0.6rem 3.1rem 0 0; }
.crn-big .crn-line { font-size: 1.125rem; }
.crn .crn-big .crn-add { position: absolute; right: 0; bottom: 0.55rem; }

.crn-end { margin-top: 1.8rem; padding-top: 1.4rem; border-top: 2px dashed var(--dash); text-align: center; }
.crn-thanks { font-size: 1.25rem; }
.crn-code { position: relative; width: 13rem; max-width: 100%; height: 3.6rem; margin: 1.1rem auto 0; overflow: hidden; }
.crn-code::before { content: ""; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 4px, currentColor 4px 5px, transparent 5px 9px, currentColor 9px 12px, transparent 12px 14px, currentColor 14px 15px, transparent 15px 18px); }
/* Le trait du lecteur de code-barres. */
.crn-scan { position: absolute; top: 0; bottom: 0; left: -6px; width: 4px; background: var(--brand); }
.crn-contact { justify-content: center; margin-top: 1.3rem; }
.crn-contact a { min-height: 2.8rem; padding: 0 0.9rem; border: 2px dashed var(--dash); font-weight: 800; font-size: 0.9375rem; }
.crn-by { margin-top: 1.4rem; color: var(--card-muted); }
/* Grand écran : du papier d'imprimante, avec ses trous de chaque côté. */
@media (min-width: 60rem) {
  .crn-shop { max-width: 70rem; }
  .crn-paper { padding: 3rem 5rem 2.4rem; }
  .crn-paper::before, .crn-paper::after { content: ""; position: absolute; top: 0; bottom: 0; width: 2.6rem; background: radial-gradient(circle at 50% 50%, var(--page) 0.42rem, transparent calc(0.42rem + 0.5px)) 0 0 / 100% 2.2rem; }
  .crn-paper::before { left: 0; border-right: 2px dotted var(--dash); }
  .crn-paper::after { right: 0; border-left: 2px dotted var(--dash); }
  .crn-head { display: grid; grid-template-columns: 1fr 1.25fr; gap: 3rem; align-items: center; text-align: left; }
  .crn-logo { margin-left: 0; }
  .crn-name { font-size: clamp(2.6rem, 4.4vw, 4rem); }
  .crn-cover { margin-top: 0; }
  .crn-bar { margin-inline: -2.4rem; padding-inline: 1.6rem; }
  .crn-list { display: grid; grid-template-columns: 1fr 1fr; gap: 0 3rem; }
  .crn-big { grid-row: span 3; }
  .crn-list:has(> :only-child) .crn-big { grid-column: 1 / -1; }
}
@media (prefers-reduced-motion: reduce) { .crn * { animation: none !important; } }
`;
