import { createHash, timingSafeEqual } from "node:crypto";
import { runAlarm } from "@/lib/security/alarm";

/*
 * L'alarme de la base (REPONSES.md, section J). GitHub appelle cette adresse
 * toutes les 5 minutes avec le secret SURVEILLANCE_SECRET.
 *
 * Sans le bon secret, ou tant qu'aucun secret n'est réglé, l'adresse répond
 * « introuvable ». Réponses : 200 tout va bien ; 423 l'alarme vient de verrouiller la base.
 */

export const dynamic = "force-dynamic";

/** Le secret doit être long : il se génère avec « npm run secret ». */
const MIN_SECRET_LENGTH = 32;

function authorized(header: string | null, secret: string): boolean {
  // On compare des empreintes de même taille, en temps constant : rien ne se devine au chronomètre.
  const given = createHash("sha256").update(header ?? "").digest();
  const expected = createHash("sha256").update(`Bearer ${secret}`).digest();
  return timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  const secret = process.env.SURVEILLANCE_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH || !authorized(request.headers.get("authorization"), secret)) {
    return new Response(null, { status: 404 });
  }

  const { outcome } = await runAlarm();
  return Response.json(
    { etat: outcome },
    { status: outcome === "alarme" ? 423 : 200, headers: { "Cache-Control": "no-store" } },
  );
}
