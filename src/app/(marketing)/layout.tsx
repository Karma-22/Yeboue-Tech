import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { getDictionary } from "@/i18n";

/** Les prix et les numéros viennent des réglages : au pire, une page les relit toutes les heures. */
export const revalidate = 3600;

/** Le site vitrine en français. La version anglaise est dans src/app/en. */
export default function MarketingLayout({ children }: LayoutProps<"/">) {
  const dict = getDictionary("fr");
  return (
    <>
      <SiteHeader locale="fr" dict={dict} />
      <main>{children}</main>
      <SiteFooter locale="fr" dict={dict} />
    </>
  );
}
