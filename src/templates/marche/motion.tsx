"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Marché : les produits du haut tombent en CSS. Ensuite,
 * un produit roule le long de chaque titre à mesure qu'on descend, les cartons
 * de prix se balancent, et chaque ajout fait tomber un produit dans le panier.
 */
function setup({ gsap, ScrollTrigger, root }: TemplateMotionTools) {
  const stops: (() => void)[] = [];

  root.querySelectorAll<HTMLElement>(".mch-cat-head").forEach((head) => {
    const name = head.querySelector(".mch-cat-name");
    const roll = head.querySelector<HTMLElement>(".mch-roll");
    if (!isBelowFold(head)) return;
    gsap.from(name, { yPercent: 60, opacity: 0, duration: 0.6, ease: "back.out(1.6)", scrollTrigger: { trigger: head, start: "top 86%", once: true } });
    if (roll) {
      // Il roule sans glisser : un tour pour chaque circonférence parcourue.
      const distance = () => head.offsetWidth - roll.offsetWidth;
      gsap.fromTo(
        roll,
        { x: () => -distance() - roll.offsetWidth * 1.3, rotation: () => -((distance() + roll.offsetWidth * 1.3) / (Math.PI * roll.offsetWidth)) * 360 },
        { x: 0, rotation: 0, ease: "none", scrollTrigger: { trigger: head, start: "top 92%", end: "top 36%", scrub: 0.6, invalidateOnRefresh: true } },
      );
    }
  });

  const items = Array.from(root.querySelectorAll<HTMLElement>(".mch-item")).filter(isBelowFold);
  if (items.length > 0) {
    const tags = (list: Element[]) => list.map((item) => item.querySelector(".mch-tag")).filter((tag) => tag !== null);
    gsap.set(items, { opacity: 0, y: 60 });
    gsap.set(tags(items), { opacity: 0, rotation: 40 });
    ScrollTrigger.batch(items, {
      start: "top 88%",
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, { opacity: 1, y: 0, duration: 0.55, ease: "back.out(1.5)", stagger: 0.1, overwrite: true });
        gsap.to(tags(batch), { opacity: 1, duration: 0.15, stagger: 0.1, delay: 0.3 });
        gsap.to(tags(batch), { rotation: 0, duration: 1.6, ease: "elastic.out(1.2, 0.25)", stagger: 0.1, delay: 0.3 });
      },
    });
  }

  const onClick = (event: MouseEvent) => {
    const button = (event.target as Element).closest<HTMLElement>(".mch-add");
    if (!button) return;
    const item = button.closest(".mch-item");
    const tag = item?.querySelector(".mch-tag");
    if (tag) gsap.fromTo(tag, { rotation: -18 }, { rotation: 0, duration: 1.3, ease: "elastic.out(1.2, 0.25)", overwrite: "auto" });
    // Un produit saute du bouton et tombe vers le panier, en bas de l'écran.
    const model = item?.querySelector(".mch-produce") ?? button.closest(".mch-cat")?.querySelector(".mch-roll");
    if (!model) return;
    const { left, top, width, height } = button.getBoundingClientRect();
    const drop = model.cloneNode(true) as SVGElement;
    drop.setAttribute("class", "mch-produce mch-drop");
    drop.removeAttribute("style");
    drop.style.left = `${left + width / 2}px`;
    drop.style.top = `${top + height / 2}px`;
    root.append(drop);
    const fall = Math.max(120, window.innerHeight - top - height);
    gsap
      .timeline({ onComplete: () => drop.remove() })
      .to(drop, { y: -70, duration: 0.28, ease: "power2.out" })
      .to(drop, { y: fall, duration: 0.5, ease: "power2.in" })
      .to(drop, { rotation: 320, duration: 0.78, ease: "none" }, 0)
      .to(drop, { x: window.innerWidth / 2 - left - width / 2, duration: 0.78, ease: "none" }, 0);
    stops.push(() => drop.remove());
  };
  root.addEventListener("click", onClick);
  stops.push(() => root.removeEventListener("click", onClick));

  return () => stops.forEach((stop) => stop());
}

export function MarcheMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
