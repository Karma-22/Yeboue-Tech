"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Braise : le gril. La grille du haut se lève toute seule
 * (en CSS) et redescend quand on quitte la page. Les photos à la une s'ouvrent
 * barreau par barreau, les morceaux s'enfilent sur la brochette, et les drapeaux
 * se plantent. Rien ne brille : des objets qui bougent.
 */

const BARS = 9;

function setup({ gsap, ScrollTrigger, root }: TemplateMotionTools) {
  const stops: (() => void)[] = [];

  // La grille se referme sur la photo quand on s'en va.
  const grill = root.querySelector<HTMLElement>(".brs-hero");
  const grate = root.querySelector<HTMLElement>(".brs-grate");
  if (grill && grate) {
    // Un second jeu de barreaux : celui du CSS garde son animation d'arrivée pour lui.
    const falling = grate.cloneNode() as HTMLElement;
    falling.style.animation = "none";
    falling.style.translate = "none";
    gsap.set(falling, { yPercent: -103 });
    grate.after(falling);
    stops.push(() => falling.remove());
    const leaving = { trigger: grill, start: "top top", end: "bottom top+=64", scrub: 0.3 };
    gsap.to(falling, { yPercent: 0, ease: "none", scrollTrigger: leaving });
    gsap.to(root.querySelector(".brs-cover img"), { scale: 1.1, ease: "none", scrollTrigger: leaving });
  }

  root.querySelectorAll<HTMLElement>(".brs-cat").forEach((category) => {
    // La brochette : la pique glisse, puis les morceaux s'enfilent dessus.
    const skewer = category.querySelector<HTMLElement>(".brs-skewer");
    if (skewer && isBelowFold(skewer)) {
      const line = gsap.timeline({ scrollTrigger: { trigger: skewer, start: "top 88%", once: true } });
      line.from(skewer.querySelector(".brs-pick"), { scaleX: 0, duration: 0.5, ease: "power3.inOut" });
      line.from(skewer.querySelectorAll(".brs-piece"), { x: () => -skewer.offsetWidth * 0.5, opacity: 0, duration: 0.55, ease: "power3.out", stagger: { each: 0.1, from: "end" } }, "-=0.2");
    }

    // Le plat à la une : des barreaux couvrent la photo et s'ouvrent.
    const shot = category.querySelector<HTMLElement>(".brs-first .brs-shot");
    if (shot && isBelowFold(shot)) {
      const bars = Array.from({ length: BARS }, (_, index) => {
        const bar = document.createElement("span");
        bar.setAttribute("aria-hidden", "true");
        Object.assign(bar.style, { position: "absolute", top: "0", bottom: "0", left: `${(index * 100) / BARS}%`, width: `${100 / BARS + 0.2}%`, background: "var(--page)", transformOrigin: "left" });
        shot.append(bar);
        return bar;
      });
      stops.push(() => bars.forEach((bar) => bar.remove()));
      gsap.to(bars, { scaleX: 0, duration: 0.75, ease: "power3.inOut", stagger: 0.07, scrollTrigger: { trigger: shot, start: "top 78%", once: true }, onComplete: () => bars.forEach((bar) => bar.remove()) });
    }

    const dishes = Array.from(category.querySelectorAll<HTMLElement>(".brs-grid > .brs-dish")).filter(isBelowFold);
    if (dishes.length > 0) {
      gsap.set(dishes, { opacity: 0, y: 44 });
      ScrollTrigger.batch(dishes, { start: "top 92%", once: true, onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.08, overwrite: true }) });
    }

  });

  // Les drapeaux se plantent : ils tombent, puis oscillent.
  const flags = Array.from(root.querySelectorAll<HTMLElement>(".brs-flag")).filter(isBelowFold);
  if (flags.length > 0) {
    gsap.set(flags, { y: -46, rotation: 16, opacity: 0 });
    ScrollTrigger.batch(flags, {
      start: "top 88%",
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, { y: 0, opacity: 1, duration: 0.3, ease: "power3.in", stagger: 0.1, delay: 0.35 });
        gsap.to(batch, { rotation: 0, duration: 1.3, ease: "elastic.out(1.1, 0.35)", stagger: 0.1, delay: 0.62 });
      },
    });
  }

  // Un ajout au panier : le drapeau du plat s'agite.
  const onClick = (event: MouseEvent) => {
    const flag = (event.target as Element).closest(".brs-add")?.parentElement?.querySelector(".brs-flag");
    if (flag) gsap.fromTo(flag, { rotation: -14 }, { rotation: 0, duration: 1.1, ease: "elastic.out(1.2, 0.3)", overwrite: "auto" });
  };
  root.addEventListener("click", onClick);
  stops.push(() => root.removeEventListener("click", onClick));

  return () => stops.forEach((stop) => stop());
}

export function BraiseMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
