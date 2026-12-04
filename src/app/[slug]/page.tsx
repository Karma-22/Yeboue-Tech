import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { EstablishmentView } from "@/components/public/establishment-view";
import { loadPublicPage } from "@/lib/public/load";
import { TYPE_LABELS } from "@/templates/types";

/* La page d'un établissement (ARCHITECTURE.md §4) : celle qu'ouvre son QR Code général. */

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const page = await loadPublicPage((await params).slug);
  if (!page) return {};
  const { establishment } = page;
  const place = [establishment.district, establishment.city].filter(Boolean).join(", ");
  return {
    // Le nom du lieu, seul : c'est sa page, pas celle de la plateforme.
    title: { absolute: establishment.name },
    description: establishment.description || `${TYPE_LABELS[establishment.type].fr} — ${place}. La carte en ligne.`,
    robots: establishment.published && !establishment.test ? undefined : { index: false },
    openGraph: {
      title: establishment.name,
      description: establishment.description || `${TYPE_LABELS[establishment.type].fr} — ${place}. La carte en ligne.`,
      ...(establishment.coverUrl ? { images: [{ url: establishment.coverUrl }] } : {}),
    },
  };
}

export default async function EstablishmentPage({ params, searchParams }: PageProps<"/[slug]">) {
  const [{ slug }, { lang }] = await Promise.all([params, searchParams]);
  const page = await loadPublicPage(slug);
  if (!page) notFound();
  // Une ancienne adresse mène à la nouvelle : un QR Code imprimé avant le changement marche toujours. Jamais « pour
  // toujours » : l'établissement peut reprendre son ancienne adresse, et le navigateur tournerait en rond.
  if (page.establishment.slug !== slug) redirect(`/${page.establishment.slug}${lang === "en" ? "?lang=en" : ""}`);
  return <EstablishmentView page={page} table={null} lang={lang === "en" ? "en" : "fr"} />;
}
