"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Crépuscule : le soleil se couche dans la lagune à
 * mesure qu'on descend, les fenêtres de l'autre rive s'allument, et les volets
 * de chaque article s'ouvrent quand on arrive à son étage.
 */
function setup({ gsap, ScrollTrigger, root }: TemplateMotionTools) {
  const stops: (() => void)[] = [];
  const sky = root.querySelector<HTMLElement>(".crp-sky");
  if (sky) {
    const all = <Kind extends Element>(selector: string) => Array.from(sky.querySelectorAll<Kind>(selector));
    // Les fenêtres de l'autre rive : la moitié s'allume à l'arrivée, le reste à mesure que le soleil descend.
    const lights = all<SVGElement>(".crp-light");
    const half = Math.ceil(lights.length / 2);
    gsap.to(lights.slice(0, half), { opacity: 1, duration: 0.15, stagger: 0.3, delay: 1 });
    const leaving = { trigger: sky, start: "top top", end: "bottom top", scrub: 0.4 };
    gsap.to(lights.slice(half), { opacity: 1, duration: 0.02, stagger: 0.5 / half, ease: "none", scrollTrigger: leaving });
    gsap.to(all("[data-sun]"), { y: 190, ease: "none", scrollTrigger: leaving });
    gsap.to(all(".crp-glints"), { opacity: 0, ease: "none", scrollTrigger: { ...leaving, start: "15% top", end: "70% top" } });
    gsap.to(all("[data-boat]"), { x: -86, ease: "none", scrollTrigger: leaving });
    all<HTMLElement>("[data-band]").forEach((band, index) => gsap.to(band, { yPercent: 16 + index * 12, ease: "none", scrollTrigger: leaving }));

    // L'eau clapote, les palmes bougent : seulement tant qu'on les voit.
    const breeze = gsap.timeline({ scrollTrigger: { trigger: sky, start: "top bottom", end: "70% top", toggleActions: "play pause resume pause" } });
    all("[data-glint]").forEach((glint, index) => breeze.to(glint, { x: index % 2 ? 9 : -9, duration: 1.9 + index * 0.17, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0));
    all("[data-palm]").forEach((palm, index) => breeze.fromTo(palm, { rotation: -2.2, svgOrigin: "0 0" }, { rotation: 2.6, duration: 2.6 + index * 0.5, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0));
    stops.push(() => breeze.kill());
  }

  // Un ajout au panier : les deux verres trinquent.
  const onClick = (event: MouseEvent) => {
    if (!(event.target as Element).closest(".crp-add")) return;
    root.querySelectorAll("[data-glass]").forEach((glass, index) =>
      gsap.fromTo(glass, { rotation: index ? -7 : 7, transformOrigin: "50% 100%" }, { rotation: 0, duration: 0.9, ease: "elastic.out(1.2, 0.3)", overwrite: "auto" }),
    );
  };
  root.addEventListener("click", onClick);
  stops.push(() => root.removeEventListener("click", onClick));

  root.querySelectorAll<HTMLElement>(".crp-cat-name").forEach((sign) => {
    if (!isBelowFold(sign)) return;
    // L'enseigne s'allume : éteinte, un essai, puis allumée.
    gsap.timeline({ scrollTrigger: { trigger: sign, start: "top 88%", once: true } }).from(sign, { opacity: 0.12, duration: 0.05 }).to(sign, { opacity: 1, duration: 0.08, delay: 0.12 }).to(sign, { opacity: 0.2, duration: 0.05 }).to(sign, { opacity: 1, duration: 0.1, delay: 0.1 });
  });

  root.querySelectorAll<HTMLElement>(".crp-window").forEach((pane, index) => {
    if (!isBelowFold(pane)) return;
    const [left, right] = ["left", "right"].map((side) => {
      const shutter = document.createElement("span");
      shutter.className = "crp-shutter";
      shutter.style.setProperty(side, "0");
      shutter.setAttribute("aria-hidden", "true");
      pane.append(shutter);
      stops.push(() => shutter.remove());
      return shutter;
    });
    const opening = { transformPerspective: 600, duration: 1, ease: "power2.inOut", delay: (index % 3) * 0.12 };
    ScrollTrigger.create({
      trigger: pane,
      start: "top 78%",
      once: true,
      onEnter: () => {
        gsap.to(left, { ...opening, rotationY: -108, transformOrigin: "0 50%" });
        gsap.to(right, { ...opening, rotationY: 108, transformOrigin: "100% 50%", onComplete: () => [left, right].forEach((shutter) => shutter.remove()) });
      },
    });
  });

  return () => stops.forEach((stop) => stop());
}

export function CrepusculeMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
