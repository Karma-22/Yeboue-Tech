"use client";

import { useActionState } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormNotice } from "@/components/ui/form-notice";
import { Input, Select, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";
import type { FormState } from "@/lib/validation/forms";

export interface FieldSpec {
  name: string;
  label: string;
  kind?: "text" | "textarea" | "select" | "date" | "number" | "checkbox" | "tel" | "email" | "hidden";
  value?: string;
  options?: readonly (readonly [value: string, label: string])[];
  hint?: string;
  optional?: boolean;
  placeholder?: string;
  /** Prend toute la largeur. */
  wide?: boolean;
  rows?: number;
}

interface QuickFormProps {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  fields: readonly FieldSpec[];
  submit: string;
  columns?: 1 | 2 | 3;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  /** La question posée avant d'envoyer, pour ce qui ne se rattrape pas. */
  confirm?: string;
  className?: string;
}

const COLUMNS = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" } as const;
const WIDE = { 1: "", 2: "sm:col-span-2", 3: "sm:col-span-3" } as const;

/**
 * Un formulaire de l'administration, décrit par la liste de ses champs. La page,
 * rendue par le serveur, n'a qu'à donner la liste et l'action ; les erreurs
 * reviennent sous chaque champ.
 */
export function QuickForm({ action, fields, submit, columns = 1, variant, size, confirm, className }: QuickFormProps) {
  const [state, send, pending] = useActionState(action, {});
  return (
    <form
      action={send}
      noValidate
      className={cn("grid gap-4", COLUMNS[columns], className)}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {fields.map((field) => {
        const value = state.values?.[field.name] ?? field.value ?? "";
        if (field.kind === "hidden") return <input key={field.name} type="hidden" name={field.name} value={field.value ?? ""} />;
        if (field.kind === "checkbox") {
          return (
            <label key={field.name} className={cn("flex min-h-11 items-start gap-3 py-2", field.wide && WIDE[columns])}>
              <input type="checkbox" name={field.name} defaultChecked={field.value === "on"} className="mt-0.5 size-5 shrink-0 accent-fg" />
              <span>
                <span className="block text-sm font-semibold">{field.label}</span>
                {field.hint && <span className="block text-sm text-fg-muted">{field.hint}</span>}
              </span>
            </label>
          );
        }
        return (
          <Field
            key={field.name}
            label={field.label}
            hint={field.hint}
            error={state.errors?.[field.name]}
            optional={field.optional}
            className={field.wide ? WIDE[columns] : undefined}
          >
            {field.kind === "textarea" ? (
              <Textarea name={field.name} defaultValue={value} placeholder={field.placeholder} rows={field.rows} />
            ) : field.kind === "select" ? (
              <Select key={value} name={field.name} defaultValue={value}>
                {field.options?.map(([option, label]) => (
                  <option key={option} value={option}>
                    {label}
                  </option>
                ))}
              </Select>
            ) : (
              <Input
                name={field.name}
                type={field.kind === "date" || field.kind === "email" || field.kind === "tel" ? field.kind : "text"}
                inputMode={field.kind === "number" ? "numeric" : undefined}
                defaultValue={value}
                placeholder={field.placeholder}
                autoComplete="off"
              />
            )}
          </Field>
        );
      })}
      <FormNotice state={state} className={WIDE[columns]} />
      <Button type="submit" variant={variant} size={size} loading={pending} className={cn("justify-self-start", WIDE[columns])}>
        {submit}
      </Button>
    </form>
  );
}
