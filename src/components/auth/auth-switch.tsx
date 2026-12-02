"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SignInForm, SignUpForm } from "@/components/auth/auth-forms";
import { GoogleSignIn } from "@/components/auth/google-button";
import { Logo, LogoMark } from "@/components/brand/logo";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { AUTH_INTRO_ATTRIBUTE } from "./auth-intro";
import { arrivedTooLate, cascadeIn, MOTION, rollLogo, WIDE } from "./auth-motion";

gsap.registerPlugin(useGSAP);

/*
 * Connexion et inscription sur une même scène (ARCHITECTURE.md §17), d'après le
 * composant « AuthSwitch » de 21st.dev, aux couleurs de Yéboué Tech.
 *
 * Sur grand écran, un très grand cercle couleur encre couvre une moitié de
 * l'écran : il porte le logo et l'invitation à passer à l'autre formulaire. Au
 * clic, il balaie l'écran jusqu'à l'autre moitié ; sous lui, les formulaires
 * changent de côté et ses grands symboles font un quart de tour. Sur téléphone,
 * le cercle devient un bandeau en haut, dont la courbe passe d'un côté à l'autre.
 *
 * Les deux adresses restent distinctes (/connexion, /inscription) : la scène vit
 * dans src/app/(acces)/layout.tsx, qui ne change pas d'une page à l'autre, et
 * suit l'adresse. Les bascules sont des transitions CSS ; l'arrivée sur la page
 * et la cascade des champs sont faites avec GSAP, sur d'autres éléments que ceux
 * qui portent les transitions, pour que les deux ne se gênent jamais.
 */

type Mode = "signin" | "signup";
const MODES: Mode[] = ["signin", "signup"];

/** Ce que dit le cercle, selon la page : l'invitation à passer à l'autre formulaire. */
const PANELS: Record<Mode, { title: string; text: string; cta: string; href: string }> = {
  signin: {
    title: "Nouveau ici ?",
    text: "Mettez votre carte en ligne en quinze minutes. L'essai de {days} jours est gratuit.",
    cta: "Créer mon compte",
    href: "/inscription",
  },
  signup: {
    title: "Déjà un compte ?",
    text: "Retrouvez votre carte, vos commandes et vos QR Codes.",
    cta: "Me connecter",
    href: "/connexion",
  },
};

/** La courbe de toutes les bascules : un départ et une arrivée en douceur. */
const EASE = "ease-[cubic-bezier(0.7,0,0.25,1)]";

/**
 * La scène. `children` est ce que rend la page en cours : le message « mot de
 * passe changé » sur /connexion, rien sur /inscription.
 */
export function AuthSwitch({ children, trialDays, signupNotice }: { children: React.ReactNode; trialDays: number; signupNotice: string | null }) {
  const pathname = usePathname();
  const mode: Mode = pathname.startsWith("/inscription") ? "signup" : "signin";
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef<Mode>(mode);

  // L'arrivée sur la page, une fois.
  useGSAP(
    () => {
      const late = arrivedTooLate();
      const media = gsap.matchMedia();

      if (!late) {
        media.add({ motion: MOTION, wide: WIDE }, (context) => {
          const { motion, wide } = context.conditions as { motion: boolean; wide: boolean };
          if (!motion) return;
          const q = gsap.utils.selector(root);
          const current = shown.current;
          const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });

          if (wide) {
            // Le cercle arrive de son côté de l'écran, comme pendant une bascule.
            const side = current === "signin" ? -1 : 1;
            timeline.from(q("[data-switch-circle]"), { x: side * 0.45 * window.innerWidth, duration: 1.3, ease: "expo.out" }, 0);
            const panel = q(`[data-panel-content="${current}"]`)[0];
            rollLogo(timeline, panel?.querySelector("[data-switch-logo]"), 0.15);
            const marks = panel ? Array.from(panel.querySelectorAll("[data-panel-mark]")) : [];
            const items = panel ? Array.from(panel.querySelectorAll("[data-panel-item]")) : [];
            if (marks.length) {
              timeline.from(
                marks,
                { rotation: -90, scale: 0.8, opacity: 0, duration: 1.2, ease: "back.out(1.5)", stagger: 0.15, clearProps: "transform,opacity" },
                0.25,
              );
            }
            if (items.length) {
              timeline.from(items, { y: 28, opacity: 0, duration: 0.8, stagger: 0.08, clearProps: "transform,opacity" }, 0.4);
            }
          } else {
            // Sur téléphone, le bandeau descend, puis son contenu arrive.
            timeline.from(q("[data-switch-band]"), { yPercent: -100, duration: 0.85, ease: "expo.out" }, 0);
            rollLogo(timeline, q("[data-switch-band] [data-switch-logo]")[0], 0.2);
            const items = q(`[data-band-content="${current}"] [data-panel-item]`);
            if (items.length) {
              timeline.from(items, { y: 18, opacity: 0, duration: 0.6, stagger: 0.07, clearProps: "transform,opacity" }, 0.35);
            }
          }

          const form = q(`[data-form="${current}"]`)[0];
          if (form) cascadeIn(timeline, form, wide ? 0.3 : 0.45);
        });
      }

      // Tout est prêt (ou rien ne bougera) : la page peut s'afficher.
      document.documentElement.removeAttribute(AUTH_INTRO_ATTRIBUTE);
      return () => media.revert();
    },
    { scope: root },
  );

  // À chaque bascule : quand le cercle a découvert le nouveau formulaire, ses champs montent en cascade.
  useGSAP(
    () => {
      if (shown.current === mode) return;
      shown.current = mode;
      const media = gsap.matchMedia();
      media.add({ motion: MOTION, wide: WIDE }, (context) => {
        const { motion, wide } = context.conditions as { motion: boolean; wide: boolean };
        const form = root.current?.querySelector(`[data-form="${mode}"]`);
        if (motion && form) cascadeIn(gsap.timeline({ delay: wide ? 0.8 : 0.1 }), form);
      });
      return () => media.revert();
    },
    { scope: root, dependencies: [mode], revertOnUpdate: true },
  );

  return (
    <div ref={root} data-mode={mode} data-intro="" className="group/auth relative isolate min-h-dvh overflow-clip bg-surface">
      {/* Grand écran : le cercle, centré sur le bord de sa moitié d'écran. */}
      <div aria-hidden="true" data-switch-circle="" className="pointer-events-none absolute top-1/2 left-1/2 z-20 hidden lg:block">
        <div
          data-theme="contrast"
          className={cn(
            "size-[2000px] -translate-x-full -translate-y-1/2 rounded-full bg-surface transition-transform duration-[1600ms] motion-reduce:transition-none",
            EASE,
            "group-data-[mode=signup]/auth:translate-x-0",
          )}
        />
      </div>

      {/* Téléphone : le cercle devient un bandeau, dont la courbe passe d'un côté à l'autre. */}
      <div
        data-switch-band=""
        data-theme="contrast"
        className={cn(
          "relative isolate z-20 overflow-hidden bg-surface px-5 pt-6 pb-12 sm:px-10 lg:hidden",
          "transition-[border-radius] duration-700 motion-reduce:transition-none",
          EASE,
          "[border-bottom-left-radius:85%_3rem] [border-bottom-right-radius:15%_1.25rem]",
          "group-data-[mode=signup]/auth:[border-bottom-left-radius:15%_1.25rem] group-data-[mode=signup]/auth:[border-bottom-right-radius:85%_3rem]",
        )}
      >
        <LogoMark
          aria-hidden="true"
          className={cn(
            "absolute -top-16 -right-16 -z-10 size-56 opacity-15 transition-[rotate] duration-700 motion-reduce:transition-none",
            EASE,
            "group-data-[mode=signup]/auth:rotate-90",
          )}
        />
        <Link href="/" data-switch-logo="" className="inline-flex rounded-sm">
          <Logo className="h-7" />
        </Link>
        <div className="mt-7 grid">
          {MODES.map((m) => (
            <div
              key={m}
              data-band-content={m}
              inert={m !== mode}
              className={cn(
                "col-start-1 row-start-1 transition-[translate,opacity] duration-500 motion-reduce:transition-none",
                EASE,
                m === mode
                  ? "translate-x-0 opacity-100 delay-150"
                  : cn("pointer-events-none opacity-0", m === "signin" ? "-translate-x-10" : "translate-x-10"),
              )}
            >
              <p data-panel-item="" className="type-title">
                {PANELS[m].title}
              </p>
              <p data-panel-item="" className="mt-1.5 max-w-xs text-sm text-fg-muted">
                {PANELS[m].text.replace("{days}", String(trialDays))}
              </p>
              <Link data-panel-item="" href={PANELS[m].href} className={cn(buttonStyles({ variant: "outline" }), "mt-5")}>
                {PANELS[m].cta}
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Les formulaires : à droite pour se connecter, à gauche pour s'inscrire, sur grand écran. */}
      <div
        className={cn(
          "relative z-10 flex justify-center px-5 pt-10 pb-16 sm:px-10",
          "lg:min-h-dvh lg:w-1/2 lg:translate-x-full lg:items-center lg:py-16 lg:transition-transform lg:delay-500 lg:duration-[1100ms] motion-reduce:transition-none",
          EASE,
          "lg:group-data-[mode=signup]/auth:translate-x-0",
        )}
      >
        <div className="grid w-full max-w-md">
          {MODES.map((m) => (
            <section
              key={m}
              data-form={m}
              inert={m !== mode}
              className={cn(
                "col-start-1 row-start-1 lg:self-center lg:transition-opacity lg:delay-[750ms] lg:duration-300 motion-reduce:transition-none",
                m === mode ? "opacity-100" : "pointer-events-none opacity-0 max-lg:hidden",
              )}
            >
              {m === "signin" ? <SignInSide notice={children} /> : <SignUpSide trialDays={trialDays} notice={signupNotice} />}
            </section>
          ))}
        </div>
      </div>

      {/* Grand écran : ce que dit le cercle, de son côté. */}
      <div data-theme="contrast" className="pointer-events-none absolute inset-0 z-30 hidden lg:grid lg:grid-cols-2">
        {MODES.map((m) => (
          <Panel key={m} mode={m} active={m === mode} trialDays={trialDays} />
        ))}
      </div>
    </div>
  );
}

/** Ce que dit le cercle sur grand écran : le logo, puis l'invitation à passer à l'autre formulaire. */
function Panel({ mode, active, trialDays }: { mode: Mode; active: boolean; trialDays: number }) {
  const copy = PANELS[mode];
  const left = mode === "signin";
  return (
    <div className="relative">
      <div
        data-panel-content={mode}
        inert={!active}
        className={cn(
          "sticky top-0 isolate flex h-dvh flex-col p-12 transition-transform delay-[550ms] duration-[900ms] motion-reduce:transition-none xl:p-16",
          EASE,
          left
            ? "items-start group-data-[mode=signup]/auth:-translate-x-[130%]"
            : "items-end text-right translate-x-[130%] group-data-[mode=signup]/auth:translate-x-0",
        )}
      >
        {/* Les grands symboles du décor : un quart de tour à chaque bascule, le repère qu'on aligne. */}
        <span data-panel-mark="" aria-hidden="true" className={cn("absolute -top-28 -z-10", left ? "-left-28" : "-right-28")}>
          <LogoMark
            className={cn(
              "size-96 opacity-15 transition-[rotate] duration-[1400ms] motion-reduce:transition-none",
              EASE,
              left ? "group-data-[mode=signup]/auth:-rotate-90" : "rotate-90 group-data-[mode=signup]/auth:rotate-0",
            )}
          />
        </span>
        <span data-panel-mark="" aria-hidden="true" className={cn("absolute -bottom-24 -z-10", left ? "-left-20" : "-right-20")}>
          <LogoMark
            className={cn(
              "size-72 opacity-10 transition-[rotate] duration-[1400ms] motion-reduce:transition-none",
              EASE,
              left ? "group-data-[mode=signup]/auth:rotate-90" : "-rotate-90 group-data-[mode=signup]/auth:rotate-0",
            )}
          />
        </span>

        <Link href="/" data-switch-logo="" className="pointer-events-auto inline-flex rounded-sm">
          <Logo className="h-8" />
        </Link>
        <div className="my-auto max-w-sm">
          <p data-panel-item="" className="type-display-2">
            {copy.title}
          </p>
          <p data-panel-item="" className="type-lead mt-4 text-fg-muted">
            {copy.text.replace("{days}", String(trialDays))}
          </p>
          <Link
            data-panel-item=""
            href={copy.href}
            className={cn(buttonStyles({ variant: "outline", size: "lg" }), "pointer-events-auto mt-8")}
          >
            {copy.cta}
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Le formulaire de connexion. Ses enfants directs arrivent en cascade (`cascadeIn`). */
function SignInSide({ notice }: { notice: React.ReactNode }) {
  return (
    <>
      <h1 className="type-display-3">Bon retour.</h1>
      <p className="mt-3 text-fg-muted">Connectez-vous pour gérer votre établissement.</p>
      {notice}
      <div className="mt-8">
        <SignInForm />
      </div>
      <div className="mt-6">
        <GoogleSignIn label="Se connecter avec Google" />
      </div>
    </>
  );
}

/** Le formulaire d'inscription. Ses enfants directs arrivent en cascade (`cascadeIn`). */
function SignUpSide({ trialDays, notice }: { trialDays: number; notice: string | null }) {
  return (
    <>
      <p className="type-eyebrow text-accent-text">Étape 1 sur 2</p>
      <h1 className="type-display-3 mt-3">Créez votre compte.</h1>
      <p className="mt-3 text-fg-muted">
        Ensuite, quinze minutes pour mettre votre carte en ligne. L&apos;essai de {trialDays} jours est gratuit,
        sans rien payer aujourd&apos;hui.
      </p>
      {notice && (
        <p role="status" className="mt-6 rounded-md bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
          {notice}
        </p>
      )}
      <div className="mt-8">
        <SignUpForm />
      </div>
      <div className="mt-6">
        <GoogleSignIn label="S'inscrire avec Google" />
      </div>
    </>
  );
}
