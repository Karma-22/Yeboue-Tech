import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

/* Les petites pièces communes des pages d'administration. */

/** « Rien ici » : dit ce qui apparaîtrait, plutôt que de laisser un blanc. */
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line-strong p-8 text-center text-fg-muted">{children}</p>;
}

/** Un libellé et sa valeur, face à face. */
export function Facts({ rows }: { rows: [label: string, value: React.ReactNode][] }) {
  return (
    <dl className="grid gap-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-fg-muted">{label}</dt>
          <dd className="min-w-0 text-right font-semibold break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Des vues d'une même liste : « Tous », « Corbeille »… */
export function Views({ items }: { items: { href: string; label: string; current: boolean; count?: number }[] }) {
  return (
    <nav className="mb-6 flex gap-1 overflow-x-auto [scrollbar-width:none]">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.current ? "page" : undefined}
          className={cn(
            "flex h-10 shrink-0 items-center gap-2 rounded-md px-3.5 text-sm font-semibold whitespace-nowrap",
            item.current ? "bg-fg text-surface" : "text-fg-muted hover:bg-fg/7 hover:text-fg",
          )}
        >
          {item.label}
          {item.count !== undefined && <span className="tabular-nums opacity-70">{item.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** Une longue action rangée : on ne la voit que si on la cherche. */
export function Fold({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-t border-line first:border-t-0">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-4 py-3 font-semibold select-none [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden="true" className="text-xl leading-none text-fg-muted transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="pt-1 pb-5">{children}</div>
    </details>
  );
}

export type Light = "good" | "warning" | "bad" | "off";
const LIGHTS: Record<Light, { tone: "success" | "warning" | "danger" | "neutral"; text: string }> = {
  good: { tone: "success", text: "Bon" },
  warning: { tone: "warning", text: "À voir" },
  bad: { tone: "danger", text: "En panne" },
  off: { tone: "neutral", text: "Pas réglé" },
};

/** L'état d'une partie du site, en un mot et une phrase. */
export function Status({ name, light, text, children }: { name: string; light: Light; text: string; children?: React.ReactNode }) {
  return (
    <div className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">
      <div>
        <p className="flex flex-wrap items-center gap-2.5 font-semibold">
          {name}
          <Badge tone={LIGHTS[light].tone}>{LIGHTS[light].text}</Badge>
        </p>
        <p className="mt-0.5 text-sm text-fg-muted">{text}</p>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
