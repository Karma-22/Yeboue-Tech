"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { guestName, ranked } from "@/lib/orders/tab";
import { lastName, setLastName } from "@/lib/public/memory";
import { fill, type TableLabels } from "../shell-labels";
import { GuestDot, NameForm, WhoPicker } from "./pieces";
import { words, type Table } from "./use-table";

/**
 * Le petit bloc posé au-dessus de la barre du panier, dès qu'on est plusieurs :
 * pour qui est le prochain plat, et, au début, qui on est. Seul à table, il
 * n'existe pas.
 */
export function TablePanel({ table, who, labels, onPick }: { table: Table; who: string; labels: TableLabels; onPick: (who: string) => void }) {
  const { store, state } = table;
  const { tab, me } = state;
  const [dismissed, setDismissed] = useState(false);
  const [naming, setNaming] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const people = ranked(tab);
  const self = tab.guests[me];
  if (people.length < 2 || state.phase !== "in" || !self) return null;

  const others = people.filter(([, guest]) => guest.device !== self.device);
  const chose = Boolean(tab.draft[me]);
  // Le mot d'accueil s'en va au premier plat choisi : il a dit ce qu'il avait à dire.
  const welcome = !dismissed && (naming || (!chose && tab.orderedAt === null && (self.name === "" || others.length > 0)));

  return (
    <div data-theme="light" className="pointer-events-auto w-full max-w-md rounded-lg bg-surface-raised p-1.5 font-sans text-fg shadow-lg ring-1 ring-line-strong">
      {welcome && (
        <div className="px-2 pt-1 pb-2">
          {naming ? (
            <NameForm
              placeholder={labels.namePlaceholder}
              submit={labels.nameSave}
              initial={self.name || lastName()}
              onSubmit={(name) => {
                store.setName(me, name);
                setLastName(name);
                setNaming(false);
              }}
            />
          ) : (
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 text-sm">
                <p>{self.name ? labels.joined : fill(labels.youAre, { name: guestName(tab, me, words(labels)) })}</p>
                <div className="flex flex-wrap gap-x-5">
                  {self.name === "" && (
                    <button type="button" onClick={() => setNaming(true)} className="min-h-9 font-semibold underline underline-offset-4">
                      {labels.myName}
                    </button>
                  )}
                  {others.length > 0 && (
                    <button
                      type="button"
                      disabled={leaving}
                      onClick={async () => {
                        setLeaving(true);
                        await store.leave();
                        setLeaving(false);
                      }}
                      className="min-h-9 font-semibold underline underline-offset-4 disabled:opacity-50"
                    >
                      {labels.notWithThem}
                    </button>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                aria-label={labels.close}
                className="-mt-1 -mr-1 grid size-10 shrink-0 place-items-center rounded-md text-fg-muted"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          )}
        </div>
      )}
      <div className="flex items-center gap-2">
        <WhoPicker tab={tab} me={me} who={who} labels={labels} onPick={onPick} className="min-w-0 flex-1" />
        <span className="flex shrink-0 pr-1" role="img" aria-label={fill(labels.people[1], { n: people.length })}>
          {people.slice(0, 4).map(([key]) => (
            <GuestDot key={key} tab={tab} who={key} className="-mr-1.5 ring-2 ring-surface-raised last:mr-0" />
          ))}
          {people.length > 4 && <span className="self-center pl-2.5 text-sm font-semibold">+{people.length - 4}</span>}
        </span>
      </div>
    </div>
  );
}
