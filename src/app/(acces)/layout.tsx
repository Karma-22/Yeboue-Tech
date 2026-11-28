import { AuthSwitch } from "@/components/auth/auth-switch";

/**
 * Connexion et inscription : une même scène, qui bascule de l'une à l'autre
 * (src/components/auth/auth-switch.tsx, ARCHITECTURE.md §17). Elle reste en
 * place d'une page à l'autre, c'est ce qui permet la bascule. Chaque page ne
 * fournit que ses vérifications et, pour la connexion, son message éventuel.
 */
export default function AccessLayout({ children }: LayoutProps<"/">) {
  return <AuthSwitch>{children}</AuthSwitch>;
}
