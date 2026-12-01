"use client";

import { useTemplateMotion, type TemplateMotionTools } from "../kit/motion";
import { isBelowFold } from "../kit/reveals";

/*
 * Le mouvement du modèle Épure : le plan se trace. Les cotes s'écartent depuis
 * leur valeur, le cadre de chaque pièce se dessine trait par trait, puis la
 * photo apparaît dedans, comme on rend un dessin.
 */
const SVG = "http://www.w3.org/2000/svg";

function setup({ gsap, ScrollTrigger, root }: TemplateMotionTools) {
  const stops: (() => void)[] = [];

  /** Trace le contour d'un cadre par-dessus le sien, puis le lui rend. */
  const trace = (frame: HTMLElement, at: ReturnType<typeof gsap.timeline>, position: number) => {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    Object.assign(svg.style, { position: "absolute", inset: "-1.5px", width: "calc(100% + 3px)", height: "calc(100% + 3px)", overflow: "visible" });
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", "M0 0H100V100H0Z");
    path.setAttribute("pathLength", "1");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.5");
    path.setAttribute("vector-effect", "non-scaling-stroke");
    svg.append(path);
    frame.append(svg);
    stops.push(() => svg.remove());
    gsap.set(frame, { borderColor: "transparent" });
    gsap.set(frame.querySelector("img"), { opacity: 0 });
    at.fromTo(path, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.85, ease: "power2.inOut" }, position);
    at.to(frame.querySelector("img"), { opacity: 1, duration: 0.6, ease: "power1.in" }, position + 0.5);
    at.add(() => {
      svg.remove();
      frame.style.removeProperty("border-color");
    });
  };

  root.querySelectorAll<HTMLElement>(".epu-cat-head").forEach((head) => {
    if (!isBelowFold(head)) return;
    const line = gsap.timeline({ scrollTrigger: { trigger: head, start: "top 88%", once: true } });
    line.from(head.querySelector(".epu-no"), { scale: 0, rotation: -180, duration: 0.5, ease: "power3.out" });
    line.from(head.querySelector(".epu-cat-name"), { opacity: 0, x: -18, duration: 0.45, ease: "power3.out" }, "-=0.25");
    line.from(head.querySelector(".epu-cat-rule"), { scaleX: 0, duration: 0.7, ease: "power3.inOut" }, "-=0.35");
  });

  const pieces = Array.from(root.querySelectorAll<HTMLElement>(".epu-piece")).filter(isBelowFold);
  pieces.forEach((piece) => {
    const [dim, frame] = [piece.querySelector<HTMLElement>(".epu-dim"), piece.querySelector<HTMLElement>(".epu-shot")];
    const line = gsap.timeline({ paused: true });
    if (dim) line.fromTo(dim, { "--open": 0 }, { "--open": 1, duration: 0.7, ease: "power2.out" }, 0.1);
    if (frame) trace(frame, line, 0);
    line.from(piece.querySelectorAll(".epu-text > *"), { opacity: 0, y: 10, duration: 0.4, ease: "power2.out", stagger: 0.07 }, 0.55);
    line.fromTo(piece.querySelectorAll(".epu-add"), { opacity: 0 }, { opacity: 1, duration: 0.3, clearProps: "opacity" }, 0.8);
    ScrollTrigger.create({ trigger: piece, start: "top 90%", once: true, onEnter: () => line.play() });
  });

  const rows = Array.from(root.querySelectorAll<HTMLElement>(".epu-row")).filter(isBelowFold);
  if (rows.length > 0) {
    gsap.set(rows, { opacity: 0, clipPath: "inset(0 100% 0 0)" });
    ScrollTrigger.batch(rows, { start: "top 95%", once: true, onEnter: (batch) => gsap.to(batch, { opacity: 1, clipPath: "inset(0 0% 0 0)", duration: 0.55, ease: "power2.inOut", stagger: 0.08, overwrite: true }) });
  }

  // Le haut : la cote de la façade s'écarte en arrivant.
  const first = root.querySelector(".epu-figure > .epu-dim");
  if (first) gsap.fromTo(first, { "--open": 0 }, { "--open": 1, duration: 1, ease: "power3.inOut" });

  return () => stops.forEach((stop) => stop());
}

export function EpureMotion() {
  const anchor = useTemplateMotion(setup);
  return <span ref={anchor} hidden />;
}
