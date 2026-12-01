"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Marbre : chaque dalle est poussée à sa place, sa photo
 * se découvre en biais, comme une pierre qu'on scie, et son filet de laiton se
 * sertit tout autour.
 */
function setup({ gsap, root }: TemplateMotionTools) {
  root.querySelectorAll<HTMLElement>(".mrb-cat-head").forEach((head) => {
    if (!isBelowFold(head)) return;
    gsap
      .timeline({ scrollTrigger: { trigger: head, start: "top 88%", once: true } })
      .from(head.querySelector(".mrb-cat-name"), { opacity: 0, y: 24, duration: 0.7, ease: "power3.out" })
      .from(head.querySelector(".mrb-rule"), { scaleX: 0, duration: 1, ease: "power3.inOut" }, 0.15);
  });

  const dishes = Array.from(root.querySelectorAll<HTMLElement>(".mrb-dish")).filter(isBelowFold);
  dishes.forEach((dish, index) => {
    const line = gsap.timeline({ scrollTrigger: { trigger: dish, start: "top 88%", once: true } });
    line.from(dish, { x: index % 2 === 0 ? -60 : 60, opacity: 0, duration: 0.9, ease: "power3.out" });
    line.fromTo(dish.querySelectorAll(".mrb-shot"), { clipPath: "polygon(0% 0%, 0% 0%, -30% 100%, -30% 100%)" }, { clipPath: "polygon(0% 0%, 130% 0%, 100% 100%, -30% 100%)", duration: 1.1, ease: "power3.inOut", clearProps: "clipPath" }, 0);
    line.from(dish.querySelectorAll(".mrb-shot img"), { scale: 1.2, duration: 1.6, ease: "power3.out" }, 0);
    line.from(dish.querySelectorAll(".mrb-stone"), { opacity: 0, duration: 1.4, ease: "power2.out" }, 0.2);
    line.fromTo(dish.querySelector(".mrb-inlay rect"), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut" }, 0.35);
    line.fromTo(dish.querySelectorAll(".mrb-add"), { opacity: 0 }, { opacity: 1, duration: 0.3, clearProps: "opacity" }, 1);
  });

  // La photo du haut s'éloigne derrière la plaque.
  const cover = root.querySelector(".mrb-cover");
  if (cover) gsap.to(cover, { yPercent: 14, ease: "none", scrollTrigger: { trigger: cover, start: "top top", end: "bottom top", scrub: true } });
}

export function MarbreMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
