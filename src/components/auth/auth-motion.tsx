"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { AUTH_INTRO_ATTRIBUTE, AUTH_INTRO_GIVE_UP_MS } from "./auth-intro";

gsap.registerPlugin(useGSAP, SplitText);

/*
 * L'entrée en scène des pages de compte (ARCHITECTURE.md §17) : vérification,
 * mot de passe oublié, invitation. Connexion et inscription ont leur propre
 * scène (auth-switch.tsx), qui reprend les deux mouvements définis ici.
 *
 * Le cadre, une fois : le symbole du logo roule depuis la gauche jusqu'à sa
 * place, le nom se déroule derrière lui, puis l'assiette se pose. Sur grand
 * écran, le panneau de droite s'ouvre comme un rideau et ses grands symboles
 * font un quart de tour, le repère qu'on aligne, avant de respirer doucement.
 *
 * Le contenu, à chaque page : le titre monte ligne par ligne, puis chaque bloc
 * et chaque champ arrivent en cascade.
 *
 * Rien ne bouge si la personne a demandé moins d'animations.
 */

export const MOTION = "(prefers-reduced-motion: no-preference)";
export const WIDE = "(min-width: 64rem)";

/** Le cadre a-t-il déjà fait son entrée ? D'une page de compte à l'autre, seul le contenu rejoue la sienne. */
let frameEntered = false;

/** Premier chargement, et GSAP arrive trop tard : le filet de sécurité de globals.css a déjà tout montré. */
export function arrivedTooLate(): boolean {
  return document.documentElement.hasAttribute(AUTH_INTRO_ATTRIBUTE) && performance.now() > AUTH_INTRO_GIVE_UP_MS;
}

/**
 * Le logo posé dans `container` : son symbole roule depuis la gauche, un tour
 * complet comme une roue qui s'arrête à sa place ; le nom se déroule de gauche
 * à droite derrière lui ; puis l'assiette se pose, avec un petit rebond.
 */
export function rollLogo(timeline: gsap.core.Timeline, container: Element | null | undefined, at = 0): void {
  const svg = container?.querySelector("svg");
  const mark = svg?.querySelector("[data-logo-mark]");
  const name = svg?.querySelector("[data-logo-name]");
  const plate = svg?.querySelector("[data-logo-plate]");
  if (!svg || !mark || !name || !plate) return;

  gsap.set(svg, { overflow: "visible" });
  timeline
    .from(mark, { x: -170, rotation: -360, svgOrigin: "32 32", duration: 1.05, ease: "power3.out" }, at)
    .fromTo(
      name,
      { clipPath: "inset(0% 100% 0% 0%)" },
      { clipPath: "inset(0% 0% 0% 0%)", duration: 0.75, ease: "power2.inOut", clearProps: "clipPath" },
      at + 0.55,
    )
    .from(plate, { scale: 0, transformOrigin: "50% 50%", duration: 0.6, ease: "back.out(3)" }, at + 0.85)
    .set(svg, { clearProps: "overflow" }, at + 1.5);
}

/**
 * Les enfants de `root` arrivent en cascade : un titre `h1` monte ligne par
 * ligne, chaque ligne sortant de sous un cache ; un formulaire arrive champ par
 * champ ; le reste, bloc par bloc.
 */
export function cascadeIn(timeline: gsap.core.Timeline, root: Element, at = 0): void {
  let time = at;
  for (const child of Array.from(root.children) as HTMLElement[]) {
    if (child.tagName === "H1") {
      const split = SplitText.create(child, { type: "lines", mask: "lines" });
      timeline.from(
        split.lines,
        { yPercent: 110, duration: 0.9, ease: "expo.out", stagger: 0.08, onComplete: () => split.revert() },
        time,
      );
      time += 0.08 * split.lines.length + 0.06;
      continue;
    }
    const form = child.firstElementChild instanceof HTMLFormElement ? child.firstElementChild : null;
    const targets = form ? Array.from(form.children) : [child];
    timeline.from(
      targets,
      { y: 18, opacity: 0, duration: 0.65, ease: "power3.out", stagger: 0.05, clearProps: "transform,opacity" },
      time,
    );
    time += 0.05 * targets.length + 0.04;
  }
}

/** Le cadre des pages de compte : le logo et, sur grand écran, le panneau de droite. */
export function AuthFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const late = arrivedTooLate();
      const media = gsap.matchMedia();

      if (!late) {
        media.add({ motion: MOTION, wide: WIDE }, (context) => {
          const { motion, wide } = context.conditions as { motion: boolean; wide: boolean };
          if (!motion) return;
          const q = gsap.utils.selector(root);
          const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });

          rollLogo(timeline, q("[data-auth-logo]")[0]);
          if (!wide) return;

          // Le panneau de droite s'ouvre comme un rideau.
          timeline.fromTo(
            q("[data-auth-aside]"),
            { clipPath: "inset(0% 0% 0% 100%)" },
            { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "expo.inOut", clearProps: "clipPath" },
            0,
          );
          // Ses grands symboles font un quart de tour, le repère qu'on aligne, puis leurs assiettes se posent.
          const marks = q("[data-auth-aside-mark]");
          timeline
            .from(marks, { rotation: -90, scale: 0.82, opacity: 0, duration: 1.2, ease: "back.out(1.5)", stagger: 0.18 }, 0.4)
            .from(
              q("[data-auth-aside-mark] [data-logo-plate]"),
              { scale: 0, transformOrigin: "50% 50%", duration: 0.7, ease: "back.out(2.6)", stagger: 0.18 },
              1.05,
            );
          // La phrase monte ligne par ligne.
          const tagline = q("[data-auth-tagline]")[0];
          if (tagline) {
            const split = SplitText.create(tagline, { type: "lines", mask: "lines" });
            timeline.from(
              split.lines,
              { yPercent: 110, duration: 1, ease: "expo.out", stagger: 0.1, onComplete: () => split.revert() },
              0.6,
            );
          }
          timeline.from(q("[data-auth-subline]"), { y: 18, opacity: 0, duration: 0.8 }, 1);
          // Ensuite, le décor respire, très lentement.
          marks.forEach((mark, index) => {
            gsap.to(mark, {
              y: index ? -14 : 14,
              rotation: index ? -5 : 5,
              duration: 7 + index * 1.5,
              ease: "sine.inOut",
              yoyo: true,
              repeat: -1,
              delay: 2.4,
            });
          });
        });
      }

      // Tout est prêt (ou rien ne bougera) : la page peut s'afficher.
      document.documentElement.removeAttribute(AUTH_INTRO_ATTRIBUTE);
      frameEntered = true;
      return () => {
        media.revert();
        frameEntered = false;
      };
    },
    { scope: root },
  );

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}

/**
 * Le contenu d'une page de compte, qui arrive en cascade. Posé par
 * src/app/(auth)/template.tsx : il rejoue à chaque page.
 */
export function AuthPageMotion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const element = root.current;
      if (!element || arrivedTooLate()) return;
      const media = gsap.matchMedia();

      media.add(MOTION, () => {
        // Au premier affichage, on laisse le logo commencer à rouler ; d'une page à l'autre, la cascade part aussitôt.
        const timeline = gsap.timeline({ delay: frameEntered ? 0.05 : 0.3 });
        cascadeIn(timeline, element);
      });
      return () => media.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} data-intro="">
      {children}
    </div>
  );
}
