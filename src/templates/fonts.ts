import { JetBrains_Mono } from "next/font/google";

/*
 * Carnet garde sa police par next/font : elle n'est pas dans public/fonts, où
 * sont celles des autres modèles. Elle n'est pas préchargée : le navigateur ne
 * la télécharge que si ce modèle s'affiche.
 */

/** Carnet : les chiffres alignés d'un ticket de caisse. */
export const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap", preload: false });
