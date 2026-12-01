"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Table d'hôte : la couverture s'ouvre en CSS. Ensuite,
 * les filets s'écartent du titre, et chaque médaillon s'ouvre comme un œil,
 * puis le plat se présente dessous.
 */
function setup({ gsap, ScrollTrigger, root }: TemplateMotionTools) {
  root.querySelectorAll<HTMLElement>(".tdh-cat-name").forEach((title) => {
    if (!isBelowFold(title)) return;
    gsap
      .timeline({ scrollTrigger: { trigger: title, start: "top 88%", once: true } })
      .fromTo(title, { "--open": 0 }, { "--open": 1, duration: 1, ease: "power3.inOut" })
      .from(title, { opacity: 0, y: 14, duration: 0.6, ease: "power2.out" }, 0);
  });

  const items = Array.from(root.querySelectorAll<HTMLElement>(".tdh-item")).filter(isBelowFold);
  items.forEach((item) => {
    gsap.set(item.querySelectorAll(".tdh-oval"), { clipPath: "ellipse(50% 0% at 50% 50%)" });
    gsap.set(item.querySelectorAll(".tdh-oval img"), { scale: 1.25 });
    gsap.set(item.querySelectorAll(".tdh-dish, .tdh-desc, .tdh-price, .tdh-add"), { opacity: 0, y: 16 });
  });
  if (items.length > 0) {
    ScrollTrigger.batch(items, {
      start: "top 86%",
      once: true,
      onEnter: (batch) =>
        batch.forEach((item, index) =>
          gsap
            .timeline({ delay: index * 0.12 })
            .to(item.querySelectorAll(".tdh-oval"), { clipPath: "ellipse(50% 50% at 50% 50%)", duration: 0.95, ease: "power3.inOut" })
            .to(item.querySelectorAll(".tdh-oval img"), { scale: 1, duration: 1.4, ease: "power3.out" }, 0)
            .to(item.querySelectorAll(".tdh-dish, .tdh-desc, .tdh-price, .tdh-add"), { opacity: 1, y: 0, duration: 0.55, ease: "power2.out", stagger: 0.08 }, 0.4),
        ),
    });
  }

  // Le portrait du haut glisse dans son cadre pendant qu'on lit.
  const portrait = root.querySelector(".tdh-portrait img");
  if (portrait) gsap.fromTo(portrait, { scale: 1 }, { scale: 1.12, ease: "none", scrollTrigger: { trigger: portrait, start: "top 70%", end: "bottom top", scrub: true } });
  // Le signet pend, et balance un peu quand on fait défiler.
  const ribbon = root.querySelector(".tdh-ribbon");
  if (ribbon) gsap.to(ribbon, { rotation: 5, ease: "none", scrollTrigger: { trigger: root, start: "top top", end: "+=700", scrub: 0.6 } });
}

export function TableDhoteMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
