"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";

/*
 * Le mouvement du modèle Vitrine : le rideau, les lettres et l'écriteau sont en
 * CSS. Ici, on dit quel rayon est devant les yeux : son store s'ouvre et son
 * chevalet monte. `data-live` dit que le store existe : sans JavaScript, ou si
 * la personne demande moins d'animations, la vitre reste ouverte.
 */
function setup({ gsap, root }: TemplateMotionTools) {
  const scroller = root.querySelector<HTMLElement>(".vit-scroll");
  const rooms = Array.from(root.querySelectorAll<HTMLElement>(".vit-cat"));
  if (!scroller) return;
  const watcher = new IntersectionObserver(
    (entries) => entries.forEach(({ target, isIntersecting }) => (target as HTMLElement).toggleAttribute("data-in", isIntersecting)),
    { root: scroller, threshold: 0.55 },
  );
  rooms.forEach((room) => watcher.observe(room));
  root.dataset.live = "";

  // L'écriteau bouge quand on quitte l'entrée.
  const hang = root.querySelector(".vit-board");
  let last = 0;
  const onScroll = () => {
    if (!hang || scroller.scrollTop > scroller.clientHeight || Date.now() - last < 700) return;
    last = Date.now();
    gsap.fromTo(hang, { rotation: 6, transformOrigin: "50% -3rem" }, { rotation: 0, duration: 1.6, ease: "elastic.out(1.2, 0.25)", overwrite: "auto" });
  };
  scroller.addEventListener("scroll", onScroll, { passive: true });

  // Un ajout : le chevalet sursaute.
  const onClick = (event: MouseEvent) => {
    const easel = (event.target as Element).closest(".vit-add")?.closest(".vit-easel");
    if (easel) gsap.fromTo(easel, { rotation: -2.4, transformOrigin: "50% 100%" }, { rotation: 0, duration: 0.8, ease: "elastic.out(1.3, 0.3)", overwrite: "auto" });
  };
  root.addEventListener("click", onClick);

  return () => {
    watcher.disconnect();
    scroller.removeEventListener("scroll", onScroll);
    root.removeEventListener("click", onClick);
    delete root.dataset.live;
  };
}

export function VitrineMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
