"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";
import { Input } from "./input";

/**
 * Un champ de mot de passe qu'on peut afficher, pour vérifier ce qu'on a tapé.
 *
 * Le bouton reprend le symbole de la marque : le carré arrondi du repère de QR
 * Code. Mot de passe caché, l'œil est fermé (une paupière et ses cils) ; affiché,
 * la paupière se lève et le point braise du logo devient la pupille, qui jette un
 * coup d'œil à gauche puis à droite.
 *
 * Le doigt qui touche le bouton ne fait pas quitter le champ : sur téléphone, le
 * clavier reste ouvert et le curseur reste où il était.
 */
export function PasswordInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  const [shown, setShown] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  const toggle = () => {
    const input = field.current;
    const [start, end] = [input?.selectionStart ?? null, input?.selectionEnd ?? null];
    setShown((value) => !value);
    // Changer le type du champ remet le curseur au début dans certains navigateurs : on le replace.
    window.requestAnimationFrame(() => {
      if (input && document.activeElement === input && start !== null && end !== null) input.setSelectionRange(start, end);
    });
  };

  return (
    <span className="relative block">
      <Input
        ref={field}
        {...props}
        type={shown ? "text" : "password"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={cn("pr-14", className)}
      />
      <button
        type="button"
        onClick={toggle}
        onPointerDown={(event) => event.preventDefault()}
        aria-label={shown ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        aria-pressed={shown}
        aria-controls={props.id}
        data-shown={shown}
        className="group absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-md text-fg-muted transition-colors duration-150 hover:text-fg focus-visible:text-fg"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 transition-transform duration-200 ease-emphasized group-active:scale-90">
          {/* Le repère du QR Code, comme sur le logo. */}
          <rect x="2.6" y="2.6" width="18.8" height="18.8" rx="6.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
          {/* L'œil fermé : la paupière et ses cils. Elle se lève et s'efface quand on affiche. */}
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="transition-[translate,opacity] duration-200 ease-emphasized group-data-[shown=true]:-translate-y-1.5 group-data-[shown=true]:opacity-0"
          >
            <path d="M7 11.2Q12 15.6 17 11.2" />
            <path d="M8.7 13.5 7.8 15M12 14.6v1.8M15.3 13.5l.9 1.5" />
          </g>
          {/* La pupille : le point braise du logo. */}
          <circle
            cx="12"
            cy="12"
            r="3.7"
            className="origin-center scale-0 fill-accent opacity-0 transition-[scale,opacity] duration-300 ease-emphasized [transform-box:fill-box] group-data-[shown=true]:scale-100 group-data-[shown=true]:animate-eye-look group-data-[shown=true]:opacity-100"
          />
        </svg>
      </button>
    </span>
  );
}
