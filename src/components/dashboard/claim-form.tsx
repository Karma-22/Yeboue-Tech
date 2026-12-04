"use client";

import { useState, useTransition } from "react";
import { checkPromo, claimPayment } from "@/app/app/[estId]/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormNotice } from "@/components/ui/form-notice";
import { Input, Select } from "@/components/ui/input";
import { useKeptForm } from "@/components/ui/use-kept-form";
import { PLAN_IDS, type PlanId } from "@/config/plans";
import { DURATIONS, quote } from "@/lib/billing/quote";
import { METHOD_LABELS, type Catalog, type PayMethod } from "@/lib/settings/types";
import { formatPrice } from "@/lib/utils/format";

interface ClaimFormProps {
  establishmentId: string;
  plan: PlanId;
  catalog: Catalog;
  /** Les moyens de paiement ouverts, et le numéro où envoyer. */
  payTo: { method: PayMethod; number: string }[];
  /** À écrire en motif du paiement. */
  motive: string;
}

/** Payer : choisir l'offre et la durée, voir le prix exact et où l'envoyer, puis l'annoncer. */
export function ClaimForm({ establishmentId, plan: initialPlan, catalog, payTo, motive }: ClaimFormProps) {
  const { state, pending, onSubmit } = useKeptForm(claimPayment.bind(null, establishmentId));
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [months, setMonths] = useState<number>(1);
  const [method, setMethod] = useState<PayMethod>(payTo[0]?.method ?? "wave");
  const [code, setCode] = useState("");
  const [promo, setPromo] = useState<{ code: string; percent: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [checking, startCheck] = useTransition();
  const applyPromo = () =>
    startCheck(async () => {
      const result = await checkPromo(establishmentId, code);
      setPromo("percent" in result ? result : null);
      setPromoError("percent" in result ? null : result.message);
    });
  const price = quote(catalog, plan, months, promo);
  const number = payTo.find((entry) => entry.method === method)?.number ?? "";

  return (
    <form onSubmit={onSubmit} className="grid gap-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-3">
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
            {DURATIONS.map((value) => {
              const { percent } = quote(catalog, plan, value);
              return (
                <option key={value} value={value}>
                  {value} mois{percent > 0 ? ` (−${percent} %)` : ""}
                </option>
              );
            })}
          </Select>
        </Field>
        <Field label="Payer par" error={state.errors?.method}>
          <Select name="method" value={method} onChange={(event) => setMethod(event.target.value as PayMethod)}>
            {payTo.map((entry) => (
              <option key={entry.method} value={entry.method}>
                {METHOD_LABELS[entry.method]}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="grid gap-1 rounded-lg bg-surface-sunken p-5">
        <p className="text-sm text-fg-muted">Envoyez exactement</p>
        <p className="font-display text-3xl font-bold tabular-nums">
          {formatPrice(price.total, "FCFA")}
          {price.off > 0 && <s className="ml-3 text-base font-normal text-fg-subtle">{formatPrice(price.list)}</s>}
        </p>
        <p>
          par {METHOD_LABELS[method]} au <strong className="tabular-nums">{number}</strong>, avec en motif{" "}
          <strong className="font-display">{motive}</strong>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Référence du paiement" hint="Elle est dans le SMS de confirmation que vous recevez." error={state.errors?.reference}>
          <Input name="reference" maxLength={60} defaultValue={state.values?.reference} autoComplete="off" required />
        </Field>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <Field
            label="Code promo"
            hint={promo ? `Appliqué : −${promo.percent} %.` : undefined}
            optional
            error={promoError ?? state.errors?.promo}
          >
            <Input
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                setPromo(null);
                setPromoError(null);
              }}
              maxLength={24}
              autoComplete="off"
              className="uppercase"
            />
          </Field>
          <Button variant="outline" className="mt-[1.625rem]" loading={checking} disabled={code.trim() === ""} onClick={applyPromo}>
            Appliquer
          </Button>
        </div>
        <input type="hidden" name="promo" value={promo?.code ?? ""} />
      </div>
      <FormNotice state={state} />
      <Button type="submit" loading={pending} className="justify-self-start">
        J&apos;ai payé
      </Button>
    </form>
  );
}
