/*
 * Le premier chargement des pages de compte (ARCHITECTURE.md §17). Ce script
 * part dans la page, avant tout le reste (src/app/layout.tsx) : sur une page de
 * compte, il la marque pour que ce qui va s'animer attende GSAP, au lieu
 * d'apparaître puis de disparaître pour entrer en scène. Le filet de sécurité
 * est dans globals.css : si JavaScript tarde, tout apparaît d'office en fondu.
 * Rien n'est marqué si la personne a demandé moins d'animations.
 *
 * Il vit dans la mise en page racine parce qu'un script n'est exécuté qu'au
 * chargement de la page : rendu par une page qu'on atteint en naviguant, il ne
 * s'exécuterait pas, et React le signale comme une erreur.
 */

export const AUTH_INTRO_ATTRIBUTE = "data-auth-intro";

/** Les pages de compte : les dossiers de src/app/(acces) et src/app/(auth) (un test le vérifie). */
export const AUTH_PAGES = ["connexion", "inscription", "invitation", "mot-de-passe-oublie", "verification"] as const;

const AUTH_PATH = `^/(${AUTH_PAGES.join("|")})(/|$)`;

export const AUTH_INTRO_SCRIPT = `try{if(new RegExp(${JSON.stringify(AUTH_PATH)}).test(location.pathname)&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.setAttribute("${AUTH_INTRO_ATTRIBUTE}","")}catch(e){}`;

/**
 * Au-delà (en millisecondes depuis l'ouverture de la page), le filet de sécurité
 * de globals.css a commencé à tout montrer : GSAP ne rejoue rien. À garder sous
 * le délai de `auth-intro-fallback`.
 */
export const AUTH_INTRO_GIVE_UP_MS = 1100;
