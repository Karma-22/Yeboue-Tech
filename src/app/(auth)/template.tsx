import { AuthPageMotion } from "@/components/auth/auth-motion";

/** Rejoué à chaque page de compte : le contenu arrive en cascade (ARCHITECTURE.md §17). */
export default function AuthTemplate({ children }: { children: React.ReactNode }) {
  return <AuthPageMotion>{children}</AuthPageMotion>;
}
