"use client";

import { useActionState, useTransition } from "react";
import type { FormState } from "@/lib/validation/forms";

/**
 * Un formulaire dont les champs suivent l'écran (une case, une liste, un prix
 * calculé). Envoyé par `action`, React le viderait après chaque réponse, et les
 * champs n'afficheraient plus ce que l'écran croit : une autre offre, une autre
 * durée, une case recochée. Envoyé ainsi, il garde ce qui est affiché.
 */
export function useKeptForm(action: (previous: FormState, formData: FormData) => Promise<FormState>) {
  const [state, dispatch, pending] = useActionState(action, {});
  const [, start] = useTransition();
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    start(() => dispatch(data));
  };
  return { state, pending, onSubmit };
}
