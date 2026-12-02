"use client";

import { Printer } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "./button";

/** Imprime la page, ou l'enregistre en PDF. Il ne s'imprime pas lui-même. */
export function PrintButton({ className, label = "Imprimer, ou enregistrer en PDF" }: { className?: string; label?: string }) {
  return (
    <Button variant="outline" block onClick={() => window.print()} className={cn("print:hidden", className)}>
      <Printer aria-hidden="true" className="size-4" />
      {label}
    </Button>
  );
}
