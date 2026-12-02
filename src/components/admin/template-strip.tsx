"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { TEMPLATE_IDS, TEMPLATES, type TemplateId } from "@/config/templates";
import { cn } from "@/lib/utils/cn";

/** Les vingt modèles côte à côte : en toucher un l'applique aussitôt. */
export function TemplateStrip({ current, choose }: { current: TemplateId; choose: (id: string) => Promise<{ ok: boolean; message?: string }> }) {
  const [asked, setAsked] = useState<TemplateId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
        {TEMPLATE_IDS.map((id) => (
          <li key={id}>
            <button
              type="button"
              disabled={pending}
              aria-pressed={id === current}
              onClick={() => {
                setAsked(id);
                start(async () => {
                  const result = await choose(id);
                  setError(result.ok ? null : (result.message ?? "Cela n'a pas fonctionné."));
                });
              }}
              className={cn("block w-full rounded-md border p-1.5 text-left transition-colors", id === current ? "border-fg ring-1 ring-fg" : "border-line hover:border-line-strong")}
            >
              <span className="relative block aspect-[3/4] overflow-hidden rounded-sm bg-surface-sunken">
                <Image src={`/modeles/${id}.webp`} alt="" fill sizes="10rem" className="object-cover object-top" />
                {pending && asked === id && (
                  <span className="absolute inset-0 grid place-items-center bg-surface/70">
                    <Spinner />
                  </span>
                )}
              </span>
              <span className="mt-1.5 flex items-center justify-between gap-1 text-sm font-semibold">
                <span className="truncate">{TEMPLATES[id].name}</span>
                {id === current && <Check aria-hidden="true" className="size-4 shrink-0" />}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger-text">
          {error}
        </p>
      )}
    </>
  );
}
