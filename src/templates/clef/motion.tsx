"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Clef : les porte-clefs pendent vraiment. Ils se
 * balancent en arrivant à l'écran, quand on les effleure, et quand on fait
 * défiler vite ; un ajout au panier fait tinter la sonnette et sa clef.
 */
function setup({ gsap, ScrollTrigger, root }: TemplateMotionTools) {
  const stops: (() => void)[] = [];
  const keys = Array.from(root.querySelectorAll<HTMLElement>(".clf-key"));
  const swing = (key: Element, force: number) =>
    gsap.fromTo(key, { rotation: force }, { rotation: 0, duration: 2.2, ease: "elastic.out(1.1, 0.22)", overwrite: "auto" });

  const below = keys.filter(isBelowFold);
  if (below.length > 0) {
    gsap.set(below, { opacity: 0, y: -30 });
    ScrollTrigger.batch(below, {
      start: "top 88%",
      once: true,
      onEnter: (batch) =>
        batch.forEach((key, index) => {
          gsap.to(key, { opacity: 1, y: 0, duration: 0.35, ease: "power2.in", delay: index * 0.12 });
          gsap.delayedCall(index * 0.12 + 0.28, () => swing(key, index % 2 === 0 ? 13 : -13));
        }),
    });
  }

  // En partant, on ressort par le trou de la serrure.
  const hero = root.querySelector<HTMLElement>(".clf-hero");
  const door = root.querySelector<SVGElement>(".clf-door");
  if (hero && door) {
    // Une seconde porte : celle du CSS garde son animation d'arrivée pour elle.
    const closing = door.cloneNode(true) as SVGElement;
    const zoom = closing.querySelector<SVGElement>(".clf-zoom")!;
    zoom.style.animation = "none";
    door.after(closing);
    stops.push(() => closing.remove());
    gsap.fromTo(zoom, { scale: 13, svgOrigin: "500 465" }, { scale: 1.15, ease: "power2.out", immediateRender: true, scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.3 } });
  }

  root.querySelectorAll<HTMLElement>(".clf-rail").forEach((rail) => {
    if (isBelowFold(rail)) gsap.from(rail, { scaleX: 0, transformOrigin: "left", duration: 0.8, ease: "power3.inOut", scrollTrigger: { trigger: rail, start: "top 90%", once: true } });
  });

  // Un défilement rapide les fait tous balancer un peu, comme un courant d'air.
  let calm = true;
  ScrollTrigger.create({
    onUpdate: (self) => {
      const speed = self.getVelocity();
      if (!calm || Math.abs(speed) < 2200) return;
      calm = false;
      gsap.delayedCall(0.9, () => (calm = true));
      keys.filter((key) => ScrollTrigger.isInViewport(key)).forEach((key, index) => gsap.delayedCall(index * 0.04, () => swing(key, speed > 0 ? -5 : 5)));
    },
  });

  const listen = <Name extends keyof HTMLElementEventMap>(name: Name, handler: (event: HTMLElementEventMap[Name]) => void) => {
    root.addEventListener(name, handler, { passive: true });
    stops.push(() => root.removeEventListener(name, handler));
  };
  let last: Element | null = null;
  listen("pointerover", (event) => {
    const key = (event.target as Element).closest(".clf-key");
    if (key && key !== last) swing(key, 6);
    last = key;
  });
  listen("click", (event) => {
    const button = (event.target as Element).closest(".clf-add");
    if (!button) return;
    swing(button.closest(".clf-key")!, -11);
    const dome = root.querySelector("[data-dome]");
    if (dome) gsap.fromTo(dome, { rotation: -7, svgOrigin: "46 42" }, { rotation: 0, duration: 0.9, ease: "elastic.out(1.4, 0.2)" });
  });

  return () => stops.forEach((stop) => stop());
}

export function ClefMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
