"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Magazine : les pages du haut se feuillettent en CSS.
 * La couverture se tourne quand on la quitte, une page de papier se tourne sur
 * chaque photo, et les grands titres montent ligne par ligne, comme imprimés.
 */
function setup({ gsap, root, plugins }: TemplateMotionTools) {
  const stops: (() => void)[] = [];
  const { SplitText } = plugins;

  const cover = root.querySelector<HTMLElement>(".mag-cover");
  if (cover) {
    const leaving = { trigger: cover, start: "top top", end: "bottom top", scrub: 0.3 };
    gsap.to(cover, { rotationY: -38, transformPerspective: 1500, transformOrigin: "0 50%", ease: "power1.in", scrollTrigger: leaving });
    gsap.fromTo(cover.querySelector(".mag-photo img"), { scale: 1 }, { scale: 1.12, ease: "none", scrollTrigger: leaving });
  }

  root.querySelectorAll<HTMLElement>(".mag-cat-head").forEach((head) => {
    if (!isBelowFold(head)) return;
    const name = head.querySelector<HTMLElement>(".mag-cat-name");
    const line = gsap.timeline({ scrollTrigger: { trigger: head, start: "top 86%", once: true } });
    line.from(head, { clipPath: "inset(0 100% -10% 0)", duration: 0.9, ease: "power3.inOut", clearProps: "clipPath" });
    if (name && SplitText) {
      const split = SplitText.create(name, { type: "chars,words", mask: "chars" });
      line.from(split.chars, { yPercent: 105, duration: 0.7, ease: "power4.out", stagger: 0.025 }, 0.2);
      stops.push(() => split.revert());
    }
  });

  // Une page couvre la photo, puis se tourne autour de son bord gauche.
  root.querySelectorAll<HTMLElement>(".mag-shot").forEach((shot) => {
    if (!isBelowFold(shot)) return;
    const page = document.createElement("span");
    page.setAttribute("aria-hidden", "true");
    Object.assign(page.style, { position: "absolute", inset: "0", background: "var(--card)", boxShadow: "inset 0 0 0 1px var(--card-line)", transformOrigin: "0 50%" });
    shot.append(page);
    stops.push(() => page.remove());
    const wide = Boolean(shot.closest(".mag-lead"));
    gsap
      .timeline({ scrollTrigger: { trigger: shot, start: "top 76%", once: true } })
      .to(page, { rotationY: -102, duration: wide ? 1.4 : 1.1, ease: "power2.inOut", onComplete: () => page.remove() })
      .from(shot.querySelector("img, span:not([aria-hidden])"), { scale: 1.14, duration: 1.6, ease: "power3.out" }, 0);
  });

  root.querySelectorAll<HTMLElement>(".mag-block, .mag-other .mag-item").forEach((text) => {
    if (isBelowFold(text)) gsap.from(text, { y: 34, opacity: 0, duration: 0.8, ease: "power3.out", delay: 0.35, scrollTrigger: { trigger: text, start: "top 92%", once: true } });
  });

  return () => stops.forEach((stop) => stop());
}

const PLUGINS = ["SplitText"] as const;

export function MagazineMotion() {
  const anchor = useTemplateMotion(setup, PLUGINS);
  return <span ref={anchor} hidden />;
}
