"use client";

import { useState } from "react";
import { saveSchedule } from "@/app/app/[estId]/actions";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/form-notice";
import { Input } from "@/components/ui/input";
import { useKeptForm } from "@/components/ui/use-kept-form";
import { DAY_NAMES, type DaySlot, type WeekSchedule } from "@/lib/orders/hours";

const FIRST: DaySlot = { open: "11:00", close: "23:00" };

/** Les heures de commande, jour par jour. Une fermeture avant l'ouverture passe minuit : un bar ouvert jusqu'à 2 h. */
export function ScheduleForm({ establishmentId, schedule }: { establishmentId: string; schedule: WeekSchedule | null }) {
  const { state, pending, onSubmit } = useKeptForm(saveSchedule.bind(null, establishmentId));
  const [always, setAlways] = useState(schedule === null);
  const [days, setDays] = useState<(DaySlot | null)[]>(schedule?.days ?? Array.from({ length: 7 }, () => ({ ...FIRST })));
  const change = (day: number, slot: DaySlot | null) => setDays((current) => current.map((entry, index) => (index === day ? slot : entry)));

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="always" checked={always} onChange={(event) => setAlways(event.target.checked)} className="size-5 accent-fg" />
        <span className="font-semibold">Prendre les commandes à toute heure</span>
      </label>

      {!always && (
        <>
          <ul className="grid gap-2">
            {days.map((slot, day) => (
              <li key={DAY_NAMES.fr[day]} className="grid gap-1">
                <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <label className="flex min-h-11 items-center gap-2.5">
                    <input
                      type="checkbox"
                      name={`open${day}`}
                      checked={slot !== null}
                      onChange={(event) => change(day, event.target.checked ? { ...(days.find(Boolean) ?? FIRST) } : null)}
                      className="size-5 accent-fg"
                    />
                    <span className="font-semibold capitalize">{DAY_NAMES.fr[day]}</span>
                  </label>
                  {slot ? (
                    <span className="flex items-center gap-2">
                      <Input
                        type="time"
                        name={`from${day}`}
                        value={slot.open}
                        onChange={(event) => change(day, { ...slot, open: event.target.value })}
                        aria-label={`Ouverture, ${DAY_NAMES.fr[day]}`}
                        className="w-full max-w-32"
                      />
                      <span aria-hidden="true">–</span>
                      <Input
                        type="time"
                        name={`to${day}`}
                        value={slot.close}
                        onChange={(event) => change(day, { ...slot, close: event.target.value })}
                        aria-label={`Fermeture, ${DAY_NAMES.fr[day]}`}
                        className="w-full max-w-32"
                      />
                    </span>
                  ) : (
                    <span className="text-fg-muted">Fermé</span>
                  )}
                </div>
                {state.errors?.[`day${day}`] && (
                  <p role="alert" className="text-sm font-medium text-danger-text">
                    {state.errors[`day${day}`]}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setDays((current) => current.map(() => (current[0] ? { ...current[0] } : null)))}
            className="min-h-11 justify-self-start text-sm font-semibold underline underline-offset-4"
          >
            Mettre les heures du lundi à tous les jours
          </button>
        </>
      )}
      <FormNotice state={state} />
      <Button type="submit" loading={pending} className="justify-self-start">
        Enregistrer les heures
      </Button>
    </form>
  );
}
