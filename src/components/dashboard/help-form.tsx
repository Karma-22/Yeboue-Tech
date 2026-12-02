"use client";

import { useActionState } from "react";
import { askHelp } from "@/app/app/[estId]/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormNotice } from "@/components/ui/form-notice";
import { Input, Textarea } from "@/components/ui/input";

/** La question d'un gérant à l'équipe de la plateforme. */
export function HelpForm({ establishmentId }: { establishmentId: string }) {
  const [state, action, pending] = useActionState(askHelp.bind(null, establishmentId), {});
  return (
    <form action={action} className="grid gap-4" noValidate>
      <Field label="Le sujet" error={state.errors?.subject}>
        <Input name="subject" maxLength={80} defaultValue={state.values?.subject} placeholder="Mes QR Codes ne s'ouvrent pas" required />
      </Field>
      <Field label="Votre message" error={state.errors?.text}>
        <Textarea name="text" maxLength={1500} defaultValue={state.values?.text} required />
      </Field>
      <FormNotice state={state} />
      <Button type="submit" loading={pending} className="justify-self-start">
        Envoyer
      </Button>
    </form>
  );
}
