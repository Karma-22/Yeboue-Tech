"use client";

import { useState } from "react";
import { recordPayment } from "@/app/admin/paiements/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormNotice } from "@/components/ui/form-notice";
import { Input, Select } from "@/components/ui/input";
import { useKeptForm } from "@/components/ui/use-kept-form";
import { PLAN_IDS, type PlanId } from "@/config/plans";
import { DURATIONS, quote } from "@/lib/billing/quote";
import { METHOD_LABELS, type Catalog } from "@/lib/settings/types";
import { formatPrice } from "@/lib/utils/format";

/** Enregistrer un paiement reçu : l'offre, la durée, le montant. L'abonnement est prolongé d'autant. */
export function PaymentForm({ establishmentId, plan: initialPlan, catalog }: { establishmentId: string; plan: PlanId; catalog: Catalog }) {
  const { state, pending, onSubmit } = useKeptForm(recordPayment);
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [months, setMonths] = useState<number>(1);
  // Le montant suit l'offre et la durée, tant qu'il n'a pas été corrigé à la main.
  const [amount, setAmount] = useState<string | null>(null);
  const price = quote(catalog, plan, months);

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="establishmentId" value={establishmentId} />
      <Field label="Offre" error={state.errors?.plan}>
        <Select name="plan" value={plan} onChange={(event) => setPlan(event.target.value as PlanId)}>
          {PLAN_IDS.map((id) => (
            <option key={id} value={id}>
              {catalog.plans[id].name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Durée" error={state.errors?.months}>
        <Select name="months" value={months} onChange={(event) => setMonths(Number(event.target.value))}>
          {DURATIONS.map((value) => (
            <option key={value} value={value}>
              {value} mois
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Montant reçu (F CFA)"
        hint={price.off > 0 ? `Prix avec la remise : ${formatPrice(price.total)} au lieu de ${formatPrice(price.list)}.` : `Prix de l'offre pour cette durée : ${formatPrice(price.total)}.`}
        error={state.errors?.amount}
      >
        <Input name="amount" inputMode="numeric" value={amount ?? String(price.total)} onChange={(event) => setAmount(event.target.value)} required />
      </Field>
      <Field label="Moyen de paiement" error={state.errors?.method}>
        <Select name="method" defaultValue="wave">
          {Object.entries(METHOD_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Référence" hint="Le numéro de la transaction, si vous l'avez." optional error={state.errors?.reference}>
        <Input name="reference" maxLength={60} autoComplete="off" />
      </Field>
      <Field label="Code promo" hint="S'il en a un : il sera compté comme utilisé." optional error={state.errors?.promo}>
        <Input name="promo" maxLength={24} autoComplete="off" className="uppercase" />
      </Field>
      <FormNotice state={state} className="sm:col-span-2" />
      <Button type="submit" loading={pending} className="justify-self-start">
        Enregistrer le paiement
      </Button>
    </form>
  );
}
