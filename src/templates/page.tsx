import type { TemplateId } from "@/config/templates";
import { MenuShell, type Ordering } from "@/components/public/menu-shell";
import type { ShellLabels } from "@/components/public/shell-labels";
import type { PageTheme } from "@/lib/theme/types";
import { ThemeFonts } from "./kit/theme-fonts";
import { loadTemplate } from "./registry";
import type { TemplateData } from "./types";

interface TemplatePageProps {
  template: TemplateId;
  /** La couleur choisie par le gérant. */
  accent: string;
  /** Ses couleurs libres, ses dégradés et ses polices. `null` : ceux du modèle. */
  theme: PageTheme | null;
  data: TemplateData;
  ordering: Ordering;
  shellLabels: ShellLabels;
  /** Le bandeau du haut : fermé, ou en pause. */
  notice?: string | null;
}

/** Une page d'établissement complète : le modèle choisi, sa couleur, et le panier commun à tous. */
export async function TemplatePage({ template, accent, theme, data, ordering, shellLabels, notice = null }: TemplatePageProps) {
  const Component = await loadTemplate(template);
  return (
    <MenuShell
      template={template}
      accent={accent}
      theme={theme}
      ordering={ordering}
      items={data.categories.flatMap((category) => category.items)}
      labels={shellLabels}
      closedNotice={notice}
    >
      <ThemeFonts template={template} theme={theme} />
      <Component data={data} />
    </MenuShell>
  );
}
