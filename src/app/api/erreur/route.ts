import { z } from "zod";
import { recordError } from "@/lib/db/platform";
import { cleanMessage, cleanPath } from "@/lib/utils/error-text";
import { allow, clientKey } from "@/lib/utils/rate-limit";

const schema = z.object({ message: z.string().max(2000), path: z.string().max(300) });

/** Une page a planté sur un téléphone : on le note, pour que le fondateur le sache avant qu'un client ne le lui dise. */
export async function POST(request: Request): Promise<Response> {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response(null, { status: 403 });
  if (!allow(`erreur:${await clientKey()}`, 10, 60_000)) return new Response(null, { status: 429 });
  const text = await request.text();
  if (text.length > 4000) return new Response(null, { status: 413 });
  try {
    const { message, path } = schema.parse(JSON.parse(text));
    await recordError({ side: "client", message: cleanMessage(message), path: cleanPath(path) });
  } catch {
    // Illisible, ou base verrouillée : rien à dire au visiteur.
  }
  return new Response(null, { status: 204 });
}
