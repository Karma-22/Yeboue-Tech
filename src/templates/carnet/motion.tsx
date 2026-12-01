"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Carnet : le ticket sort de l'imprimante en CSS
 * (crn-print). Ce qui est plus bas s'imprime quand on y arrive : chaque
 * ligne de gauche à droite, par à-coups, et chaque photo de haut en bas, en
 * noir, avant de prendre ses couleurs.
 */
function setup({ gsap, ScrollTrigger, root }: TemplateMotionTools) {
  const stops: (() => void)[] = [];
  const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
  const PRINTED = "inset(0% 0% 0% 0%)";

  const printRest = () => {
    all(".crn-cat-head, .crn-text").filter(isBelowFold).forEach((line) => {
      const width = line.classList.contains("crn-text") ? 22 : 12;
      gsap.fromTo(line, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: PRINTED, duration: 0.6, ease: `steps(${width})`, clearProps: "clipPath", scrollTrigger: { trigger: line, start: "top 88%", once: true } });
    });
    all(".crn-shot").filter(isBelowFold).forEach((shot) => {
      const big = Boolean(shot.closest(".crn-big"));
      gsap
        .timeline({ scrollTrigger: { trigger: shot, start: "top 86%", once: true } })
        .fromTo(shot, { clipPath: "inset(0% 0% 100% 0%)", filter: "grayscale(1) contrast(1.5)" }, { clipPath: PRINTED, duration: big ? 1.3 : 0.6, ease: `steps(${big ? 22 : 10})`, clearProps: "clipPath" })
        .to(shot, { filter: "grayscale(0) contrast(1)", duration: 0.7, ease: "power1.inOut", clearProps: "filter" });
    });
    const adds = all(".crn-add").filter(isBelowFold);
    if (adds.length > 0) {
      gsap.set(adds, { opacity: 0 });
      ScrollTrigger.batch(adds, { start: "top 88%", once: true, onEnter: (batch) => gsap.to(batch, { opacity: 1, duration: 0.2, delay: 0.5, stagger: 0.06, clearProps: "opacity" }) });
    }

    // Le lecteur passe sur le code-barres.
    const code = root.querySelector<HTMLElement>(".crn-code");
    if (code) gsap.to(code.querySelector(".crn-scan"), { x: () => code.offsetWidth + 10, duration: 1.1, ease: "power1.inOut", repeat: 1, yoyo: true, scrollTrigger: { trigger: code, start: "top 82%", once: true } });
    ScrollTrigger.refresh();
  };

  // Le ticket descend pendant 2,65 s : on regarde où sont les choses une fois qu'il est sorti.
  // Ce qui est créé à ce moment-là a son propre contexte, pour être défait avec le reste.
  let gone = false;
  let rest: { revert: () => void } | undefined;
  const start = () => {
    if (!gone) rest = gsap.context(printRest, root);
  };
  stops.push(() => {
    gone = true;
    rest?.revert();
  });
  const paper = root.querySelector<HTMLElement>(".crn-print");
  const running = paper?.getAnimations().find((animation) => animation.playState === "running");
  if (running) running.finished.then(start, () => {});
  else start();

  // Un ajout : la ligne se réimprime.
  const onClick = (event: MouseEvent) => {
    const line = (event.target as Element).closest(".crn-add")?.parentElement?.querySelector(".crn-text");
    if (line) gsap.fromTo(line, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: PRINTED, duration: 0.45, ease: "steps(16)", clearProps: "clipPath", overwrite: "auto" });
  };
  root.addEventListener("click", onClick);
  stops.push(() => root.removeEventListener("click", onClick));

  return () => stops.forEach((stop) => stop());
}

export function CarnetMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
