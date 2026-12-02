import type { Prospect } from "@/lib/db/types";

/** Le message à envoyer à ce prospect, son nom et le lien d'exemple à leur place. */
export function prospectText(message: string, prospect: Pick<Prospect, "name" | "contact">, link: string): string {
  return message.replaceAll("{nom}", prospect.contact || prospect.name).replaceAll("{lien}", link);
}
