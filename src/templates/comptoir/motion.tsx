"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Comptoir : les verres pendus s'entrechoquent quand on
 * arrive, quand on fait défiler vite et à chaque ajout ; les articles sont
 * poussés sur l'étagère comme un verre sur le zinc ; les verres se remplissent.
 */
function setup({ gsap, ScrollTrigger, root }: TemplateMotionTools) {
  const stops: (() => void)[] = [];
  const all = <Kind extends Element>(selector: string) => Array.from(root.querySelectorAll<Kind>(selector));

  const hanging = all<SVGElement>(".cmp-hang");
  const clink = (force: number) =>
    hanging.forEach((glass, index) => {
      const side = index % 2 === 0 ? 1 : -1;
      gsap.fromTo(glass, { rotation: side * force * (0.7 + ((index * 5) % 4) * 0.15) }, { rotation: 0, duration: 1.7 + (index % 3) * 0.25, ease: "elastic.out(1.2, 0.18)", overwrite: "auto", delay: index * 0.02 });
    });
  // Ils tintent au moment où les deux verres s'arrêtent sur le comptoir.
  gsap.delayedCall(0.9, () => clink(6));
  const hero = root.querySelector(".cmp-hero");
  let calm = true;
  ScrollTrigger.create({
    trigger: hero,
    start: "top top",
    end: "bottom top",
    onUpdate: (self) => {
      const speed = Math.abs(self.getVelocity());
      if (!calm || speed < 500) return;
      calm = false;
      gsap.delayedCall(0.5, () => (calm = true));
      clink(Math.min(10, 2 + speed / 350));
    },
  });
  const photo = root.querySelector(".cmp-scene img");
  if (photo) gsap.fromTo(photo, { scale: 1 }, { scale: 1.14, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });

  all<HTMLElement>(".cmp-cat").forEach((category) => {
    const row = category.querySelector<HTMLElement>(".cmp-row");
    const plank = category.querySelector(".cmp-plank");
    const name = category.querySelector(".cmp-cat-name");
    if (!row || !isBelowFold(row)) return;
    const cards = Array.from(row.querySelectorAll<HTMLElement>(".cmp-card"));
    // Ceux qu'on voit d'abord glissent un par un ; les suivants attendent déjà sur l'étagère.
    const first = cards.slice(0, window.innerWidth < 768 ? 3 : 4);
    const line = gsap.timeline({ scrollTrigger: { trigger: row, start: "top 82%", once: true } });
    line.from(name, { x: -40, opacity: 0, duration: 0.6, ease: "power3.out" });
    line.from(plank, { scaleX: 0, duration: 0.7, ease: "power3.inOut" }, 0);
    line.from(first, { x: () => window.innerWidth, rotation: -5, duration: 1.25, ease: "power4.out", stagger: 0.16 }, 0.15);
    line.fromTo(first, { rotation: 3 }, { rotation: 0, duration: 0.9, ease: "elastic.out(1, 0.35)", stagger: 0.16, immediateRender: false }, 1);
  });

  // Un verre dessiné se remplit quand on le voit.
  all<SVGElement>(".cmp-shot .cmp-liquid").forEach((liquid) => {
    gsap.from(liquid, { scaleY: 0, duration: 1.6, ease: "power2.out", delay: 0.5, scrollTrigger: { trigger: liquid.closest(".cmp-cat"), start: "top 60%", once: true } });
  });

  // Un ajout : le sous-verre tourne sur lui-même, et les verres tintent.
  const onClick = (event: MouseEvent) => {
    const button = (event.target as Element).closest(".cmp-add");
    if (!button) return;
    const coaster = button.parentElement?.querySelector(".cmp-coaster");
    if (coaster) gsap.fromTo(coaster, { rotation: -360 }, { rotation: 0, duration: 1, ease: "power3.out", overwrite: "auto" });
    clink(7);
  };
  root.addEventListener("click", onClick);
  stops.push(() => root.removeEventListener("click", onClick));

  return () => stops.forEach((stop) => stop());
}

export function ComptoirMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
