import type { Metadata, Viewport } from "next";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Tableau de bord", robots: { index: false } };

/*
 * Quand le clavier du téléphone s'ouvre, la page rétrécit au-dessus de lui :
 * une fenêtre qui monte du bas (« + Ajouter », la recherche d'un plat) reste
 * entière, au lieu de passer sous le clavier. Android en tient compte.
 */
export const viewport: Viewport = { themeColor: "#FAF6EF", interactiveWidget: "resizes-content" };

/** Tout ce qui est sous /app demande un compte dont l'e-mail est vérifié (ARCHITECTURE.md §6.1). */
export default async function AppLayout({ children }: LayoutProps<"/app">) {
  await requireUser();
  return <div className="min-h-dvh bg-surface">{children}</div>;
}
