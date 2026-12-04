"use client";

import { useState, useTransition } from "react";
import { Pause, Play } from "lucide-react";
import { pauseOrders } from "@/app/app/[estId]/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export interface Service {
  /** La fin de la pause en cours ; 0 : jusqu'à ce qu'on rouvre ; `null` : pas de pause. */
  pausedUntil: number | null;
  /** Fermé par les horaires : ce que lisent les clients. */
  hours: string | null;
}

const CHOICES: [minutes: number, label: string][] = [
  [15, "15 minutes"],
  [30, "30 minutes"],
  [60, "1 heure"],
  [0, "Jusqu'à ce que je rouvre"],
];

/** « 21 h 30 » : Abidjan vit à l'heure universelle. */
const hour = (at: number) => {
  const [hours, minutes] = new Date(at).toISOString().slice(11, 16).split(":");
  return minutes === "00" ? `${Number(hours)} h` : `${Number(hours)} h ${minutes}`;
};

/**
 * La pause des commandes : la carte reste visible, mais personne ne peut
 * envoyer. `banner` : le bandeau qui le rappelle, sous les boutons.
 */
export function PauseControl({ establishmentId, service, banner = false }: { establishmentId: string; service: Service; banner?: boolean }) {
  const [choosing, setChoosing] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const paused = service.pausedUntil !== null;
  const run = (minutes: number | null) =>
    start(async () => {
      const result = await pauseOrders(establishmentId, minutes);
      setError(result.ok ? null : (result.message ?? "Cela n'a pas fonctionné."));
      setChoosing(false);
    });

  if (banner) {
    if (paused) {
      return (
        <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-warning-soft px-5 py-4 text-warning-text">
          <span className="min-w-0 flex-1 basis-60">
            <strong className="block font-display text-lg leading-tight">Commandes en pause</strong>
            {service.pausedUntil ? `Elles reprennent toutes seules à ${hour(service.pausedUntil)}.` : "Jusqu'à ce que vous les repreniez."} Vos clients voient
            la carte, mais ne peuvent pas envoyer.
          </span>
          <Button size="sm" loading={pending} onClick={() => run(null)}>
            <Play aria-hidden="true" className="size-4" />
            Reprendre maintenant
          </Button>
        </div>
      );
    }
    return service.hours ? (
      <p role="status" className="mb-6 rounded-lg bg-surface-sunken px-5 py-4 text-fg-muted">
        <strong className="text-fg">En dehors de vos heures de commande.</strong> Vos clients lisent : « {service.hours} »
      </p>
    ) : null;
  }

  return (
    <>
      {!paused && (
        <Button variant="outline" size="sm" onClick={() => setChoosing(true)}>
          <Pause aria-hidden="true" className="size-4" />
          Pause
        </Button>
      )}
      {error && (
        <span role="alert" className="text-sm font-medium text-danger-text">
          {error}
        </span>
      )}
      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent>
          <DialogTitle>Mettre les commandes en pause</DialogTitle>
          <DialogDescription>
            Pour souffler pendant un coup de feu, ou si quelque chose manque en cuisine. Les commandes déjà reçues restent ici.
          </DialogDescription>
          <div className="grid gap-2">
            {CHOICES.map(([minutes, label]) => (
              <Button key={minutes} variant={minutes === 0 ? "outline" : "secondary"} size="lg" block loading={pending} onClick={() => run(minutes)}>
                {label}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
