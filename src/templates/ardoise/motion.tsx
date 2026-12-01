"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Ardoise : à chaque catégorie, l'éponge passe, puis le
 * bâton de craie écrit le titre et souligne. Les plats s'écrivent l'un après
 * l'autre ; leur photo est entourée d'un geste.
 */
function setup({ gsap, ScrollTrigger, root }: TemplateMotionTools) {
  const stops: (() => void)[] = [];
  const tool = (head: HTMLElement, name: string) => {
    const element = document.createElement("span");
    element.className = name;
    element.setAttribute("aria-hidden", "true");
    head.append(element);
    stops.push(() => element.remove());
    return element;
  };

  root.querySelectorAll<HTMLElement>(".ard-cat").forEach((category) => {
    const head = category.querySelector<HTMLElement>(".ard-cat-head");
    const title = category.querySelector<HTMLElement>(".ard-cat-name");
    if (head && title && isBelowFold(head)) {
      const [sponge, stick] = [tool(head, "ard-sponge"), tool(head, "ard-stick")];
      gsap.set(title, { clipPath: "inset(-10% 100% -10% 0)" });
      gsap.set([sponge, stick], { opacity: 0 });
      const width = () => head.offsetWidth;
      gsap
        .timeline({ scrollTrigger: { trigger: head, start: "top 82%", once: true } })
        .set(sponge, { opacity: 1 })
        .fromTo(sponge, { x: -80 }, { x: () => width() - 40, duration: 0.45, ease: "power1.inOut" })
        .to(sponge, { x: -120, y: 10, rotation: -8, duration: 0.45, ease: "power1.inOut" })
        .set(sponge, { opacity: 0 })
        .set(stick, { opacity: 1 })
        .fromTo(stick, { x: 0 }, { x: () => title.offsetWidth, duration: 0.95, ease: "steps(26)" })
        .to(stick, { y: "+=6", duration: 0.07, repeat: 12, yoyo: true, ease: "none" }, "<")
        .to(title, { clipPath: "inset(-10% 0% -10% 0)", duration: 0.95, ease: "steps(26)" }, "<")
        .from(category.querySelector(".ard-line path"), { strokeDasharray: 1, strokeDashoffset: 1, duration: 0.45, ease: "power2.out" })
        .to(stick, { opacity: 0, x: "+=60", y: -50, duration: 0.3 }, "<");
    }

    const items = Array.from(category.querySelectorAll<HTMLElement>(".ard-item")).filter(isBelowFold);
    if (items.length === 0) return;
    items.forEach((item) => {
      gsap.set(item.querySelectorAll(".ard-dish, .ard-desc"), { clipPath: "inset(-10% 100% -10% 0)" });
      gsap.set(item.querySelectorAll(".ard-price, .ard-add"), { opacity: 0, scale: 0.5 });
      gsap.set(item.querySelectorAll(".ard-shot"), { opacity: 0, rotation: -40, scale: 0.8 });
    });
    ScrollTrigger.batch(items, {
      start: "top 92%",
      once: true,
      onEnter: (batch) =>
        batch.forEach((item, index) =>
          gsap
            .timeline({ delay: index * 0.14 })
            .to(item.querySelectorAll(".ard-shot"), { opacity: 1, rotation: 0, scale: 1, duration: 0.6, ease: "power3.out" })
            .to(item.querySelectorAll(".ard-dish"), { clipPath: "inset(-10% 0% -10% 0)", duration: 0.6, ease: "steps(16)" }, "-=0.35")
            .to(item.querySelectorAll(".ard-desc"), { clipPath: "inset(-10% 0% -10% 0)", duration: 0.5, ease: "power1.out" }, "-=0.2")
            .to(item.querySelectorAll(".ard-price, .ard-add"), { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2.4)", stagger: 0.08 }, "-=0.4"),
        ),
    });
  });

  return () => stops.forEach((stop) => stop());
}

export function ArdoiseMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
