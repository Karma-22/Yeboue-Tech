import type { Instrumentation } from "next";

/** Une page ou une action a planté sur le serveur : on le note, pour « Santé du site ». Vercel garde aussi le détail. */
export const onRequestError: Instrumentation.onRequestError = async (error, request) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { recordError } = await import("@/lib/db/platform");
    const { cleanMessage, cleanPath } = await import("@/lib/utils/error-text");
    const message = error instanceof Error ? error.message : String(error);
    await recordError({ side: "server", message: cleanMessage(message) || "Erreur sans message", path: cleanPath(request.path) });
  } catch {
    // La base ne répond pas : c'est peut-être elle, l'erreur. Rien ne doit s'y ajouter.
  }
};
