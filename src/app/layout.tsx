import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import { AUTH_INTRO_SCRIPT } from "@/components/auth/auth-intro";
import { site } from "@/config/site";
import "./globals.css";

// Les titres. Les axes « taille optique » et « largeur » servent aux grands titres resserrés.
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  variable: "--font-bricolage",
  display: "swap",
});

// Le texte courant et l'interface.
const sans = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
};

export const viewport: Viewport = {
  themeColor: "#FAF6EF",
};

/*
 * Applique le mode sombre avant le premier affichage, si la personne l'a
 * choisi lors d'une visite précédente (bouton de l'en-tête). Sans ce script, la
 * page apparaîtrait d'abord claire, puis basculerait. La clé « theme » est celle
 * de src/components/marketing/theme-toggle.tsx.
 */
const THEME_SCRIPT = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Les scripts ci-dessous peuvent ajouter data-theme et data-auth-intro avant que React ne prenne la main.
    // data-scroll-behavior : Next coupe le défilement doux le temps d'un changement de page.
    <html
      lang="fr"
      className={`${display.variable} ${sans.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      {/* Certaines extensions du navigateur ajoutent leurs attributs à <body> (« inmaintabuse »…) : ce n'est pas une erreur du site. */}
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Ici et pas dans les pages de compte : un script n'est exécuté qu'au chargement, jamais en naviguant. */}
        <script dangerouslySetInnerHTML={{ __html: AUTH_INTRO_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
