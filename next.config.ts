import type { NextConfig } from "next";

/*
 * Les en-têtes de sécurité (ARCHITECTURE.md §17). Le premier empêche un autre
 * site d'afficher celui-ci dans un cadre, pour faire cliquer un gérant à son
 * insu ; l'aperçu de l'écran Apparence, lui, est sur le même site. Le second dit
 * la même chose aux vieux navigateurs.
 */
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["firebase-admin"],
  headers: async () => [{ source: "/:path*", headers: SECURITY_HEADERS }],
};

export default nextConfig;
