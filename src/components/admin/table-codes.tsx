"use client";

import { useState } from "react";
import { QrDownloads, QrImage } from "@/components/dashboard/qr-card";
import { buttonStyles } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

interface Code {
  id: string;
  label: string;
  url: string;
  path: string;
}

/** Tous les QR Codes d'un restaurant. Touché, un code s'affiche en grand, pour être scanné à plusieurs. */
export function TableCodes({ codes, accent }: { codes: Code[]; accent: string }) {
  const [open, setOpen] = useState<Code | null>(null);
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {codes.map((code) => (
          <li key={code.id}>
            <button
              type="button"
              onClick={() => setOpen(code)}
              className="flex w-full flex-col items-center gap-2 rounded-md border border-line bg-white p-3 text-ink transition-colors hover:border-ink"
            >
              <QrImage url={code.url} accent={accent} className="w-full max-w-28" />
              <span className="line-clamp-1 text-sm font-semibold">{code.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        {open && (
          <DialogContent>
            <DialogTitle>{open.label}</DialogTitle>
            <DialogDescription className="text-sm break-all">{open.url}</DialogDescription>
            <div className="rounded-lg bg-white p-4">
              <QrImage url={open.url} accent={accent} className="mx-auto w-full max-w-72" />
            </div>
            <QrDownloads url={open.url} accent={accent} filename={`qr-${open.label.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}`} />
            <a href={open.path} target="_blank" rel="noopener" className={buttonStyles({ variant: "secondary", block: true })}>
              Ouvrir la page ici
            </a>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
