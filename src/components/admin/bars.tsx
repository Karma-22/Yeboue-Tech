import type { Step } from "@/lib/admin/stats";

/** Des quantités comparées, une barre par ligne. Le nombre est écrit : le dessin ne fait que l'aider. */
export function Bars({ steps, share = false }: { steps: Step[]; /** Écrit aussi la part de la ligne précédente. */ share?: boolean }) {
  const most = Math.max(1, ...steps.map((step) => step.count));
  return (
    <ul className="grid gap-3">
      {steps.map((step, index) => {
        const before = index > 0 ? steps[index - 1].count : 0;
        return (
          <li key={step.label} className="grid gap-1">
            <div className="flex justify-between gap-4 text-sm">
              <span>{step.label}</span>
              <span className="tabular-nums">
                <strong>{step.count}</strong>
                {share && before > 0 && <span className="text-fg-muted"> · {Math.round((step.count / before) * 100)} %</span>}
              </span>
            </div>
            <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-surface-sunken">
              <div className="h-full rounded-full bg-chart" style={{ width: `${(step.count / most) * 100}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
