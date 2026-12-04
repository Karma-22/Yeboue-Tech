"use client";

import { useActionState, useState, useTransition } from "react";
import { checkAdminCode, confirmPassword, sendAdminCode } from "@/app/acces-admin/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormNotice } from "@/components/ui/form-notice";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import type { FormState } from "@/lib/validation/forms";

/** Ouvrir l'administration : le mot de passe sur un appareil connu, sinon le code reçu par e-mail. */
export function GateForm({ password: startWithPassword }: { password: boolean }) {
  const [mode, setMode] = useState<"password" | "code">(startWithPassword ? "password" : "code");
  const [sent, setSent] = useState<FormState>({});
  const [sending, startSend] = useTransition();
  const [code, codeAction, checking] = useActionState(checkAdminCode, {});
  const [password, passwordAction, confirming] = useActionState(confirmPassword, {});
  const send = () => startSend(async () => setSent(await sendAdminCode()));

  if (mode === "password") {
    return (
      <form action={passwordAction} className="mt-8 grid gap-4" noValidate>
        <Field label="Votre mot de passe">
          <PasswordInput name="password" autoComplete="current-password" required />
        </Field>
        <FormNotice state={password} />
        <Button type="submit" size="lg" loading={confirming}>
          Continuer
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setMode("code");
            send();
          }}
        >
          Recevoir un code à la place
        </Button>
      </form>
    );
  }

  return (
    <div className="mt-8 grid gap-4">
      {sent.message && <FormNotice state={sent} />}
      {/* Même si l'e-mail n'est pas parti : un code de secours se saisit ici aussi. */}
      {sent.message && (
        <form action={codeAction} className="grid gap-4" noValidate>
          <Field label="Le code à six chiffres" error={code.message}>
            <Input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              className="text-center font-display text-2xl tracking-[0.35em]"
              required
            />
          </Field>
          <Button type="submit" size="lg" loading={checking}>
            Ouvrir l&apos;administration
          </Button>
        </form>
      )}
      <Button size={sent.message ? "md" : "lg"} variant={sent.message ? "ghost" : "primary"} loading={sending} onClick={send}>
        {sent.message ? "Renvoyer un code" : "Recevoir le code"}
      </Button>
    </div>
  );
}
