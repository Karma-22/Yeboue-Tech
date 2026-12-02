import path from "node:path";
import { configDefaults, defineConfig } from "vitest/config";

// Tests rapides, sans rien à lancer à côté. Ceux qui ont besoin des émulateurs
// Firebase sont dans vitest.emulators.config.mts.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // « server-only » refuse tout import hors du serveur Next : ici on teste justement du code serveur.
      "server-only": path.resolve(import.meta.dirname, "test/stubs/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    exclude: [...configDefaults.exclude, "src/**/*.emulator.test.ts"],
    // La machine de développement est lente : un test juste ne doit pas échouer parce qu'elle est occupée.
    testTimeout: 30_000,
  },
});
