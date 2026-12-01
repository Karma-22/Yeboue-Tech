import { fontFiles, type FontId } from "@/config/fonts";
import { TEMPLATES, type TemplateId } from "@/config/templates";
import type { PageTheme } from "@/lib/theme/types";
import { fontFace } from "./style";

/** Les déclarations d'une police choisie par le gérant. */
export const fontCss = (id: FontId) => fontFiles(id).map(fontFace).join("");

/**
 * Les polices choisies par le gérant, et elles seules. Celle des titres est
 * demandée tout de suite, pour que le nom du lieu ne « saute » pas à l'arrivée.
 */
export function ThemeFonts({ template, theme }: { template: TemplateId; theme: PageTheme | null }) {
  if (!TEMPLATES[template].palette || !theme) return null;
  const { title, text } = theme.fonts;
  const ids = [...new Set([title, text])].filter((id) => id !== null);
  if (ids.length === 0) return null;
  // Le fichier le plus gras sert aux titres : c'est le dernier de la liste.
  const first = title && fontFiles(title).at(-1);
  return (
    <>
      {first && <link rel="preload" as="font" type="font/woff2" href={`/fonts/${first.file}`} crossOrigin="anonymous" />}
      <style dangerouslySetInnerHTML={{ __html: ids.map(fontCss).join("") }} />
    </>
  );
}
