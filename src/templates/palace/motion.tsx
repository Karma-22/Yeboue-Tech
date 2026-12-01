"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Palace : les portes s'ouvrent en CSS. Ensuite,
 * l'aiguille de l'ascenseur suit la lecture et tremble en s'arrêtant ; les
 * plaques d'étage se vissent ; les photos se découvrent comme par une porte à
 * deux battants.
 */
function setup({ gsap, ScrollTrigger, root }: TemplateMotionTools) {
  const floors = Array.from(root.querySelectorAll<HTMLElement>(".pal-cat"));
  const needle = root.querySelector<SVGElement>(".pal-needle");
  if (needle && floors.length > 0) {
    const steps = Math.min(floors.length, 7) - 1;
    const angle = (index: number) => (steps > 0 ? -70 + (140 * Math.min(index, steps)) / steps : 0);
    // La rotation de départ est dans le dessin : GSAP prend le relais sans saut.
    needle.removeAttribute("transform");
    gsap.set(needle, { rotation: angle(0), svgOrigin: "60 60" });
    const go = (index: number) => gsap.to(needle, { rotation: angle(index), duration: 1.4, ease: "elastic.out(1, 0.45)", overwrite: true });
    floors.forEach((floor, index) => {
      ScrollTrigger.create({ trigger: floor, start: "top 45%", end: "bottom 45%", onEnter: () => go(index), onEnterBack: () => go(index) });
    });
  }

  floors.forEach((floor) => {
    const head = floor.querySelector<HTMLElement>(".pal-floor");
    if (head && isBelowFold(head)) {
      gsap
        .timeline({ scrollTrigger: { trigger: head, start: "top 88%", once: true } })
        .from(head.querySelector(".pal-plate"), { rotation: -200, scale: 0.2, opacity: 0, duration: 0.8, ease: "back.out(1.6)" })
        .from(head.querySelector(".pal-cat-name"), { opacity: 0, x: -30, duration: 0.7, ease: "power3.out" }, "-=0.45");
    }
  });

  // Les photos : deux battants s'écartent depuis le milieu.
  const shots = Array.from(root.querySelectorAll<HTMLElement>(".pal-shot")).filter(isBelowFold);
  shots.forEach((shot) => {
    gsap
      .timeline({ scrollTrigger: { trigger: shot, start: "top 84%", once: true } })
      .from(shot, { clipPath: "inset(0 50% 0 50%)", duration: 1.1, ease: "power3.inOut" })
      .from(shot.querySelector("img"), { scale: 1.25, duration: 1.6, ease: "power3.out" }, 0);
  });

  const plates = Array.from(root.querySelectorAll<HTMLElement>(".pal-item[data-plate]")).filter(isBelowFold);
  if (plates.length > 0) {
    gsap.set(plates, { opacity: 0, rotationX: -70, transformPerspective: 700, transformOrigin: "50% 0" });
    ScrollTrigger.batch(plates, { start: "top 92%", once: true, onEnter: (batch) => gsap.to(batch, { opacity: 1, rotationX: 0, duration: 0.8, ease: "back.out(1.3)", stagger: 0.1, overwrite: true }) });
  }

  // La photo du hall avance quand on entre.
  const hall = root.querySelector(".pal-scene");
  if (hall) gsap.to(hall, { yPercent: 10, ease: "none", scrollTrigger: { trigger: hall, start: "top top", end: "bottom top", scrub: true } });
}

export function PalaceMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
