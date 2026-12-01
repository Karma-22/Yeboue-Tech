/*
 * L'adresse d'une table (ARCHITECTURE.md §5 et §6.5) : son numéro, puis un code
 * tiré au hasard. Le code n'est que dans le QR Code : sans lui, on ne commande pas.
 */

/** Ni « i », ni « l », ni « o », ni 0, ni 1 : rien qui se confonde si quelqu'un doit le recopier. */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const CODE_LENGTH = 6;

/** Un nouveau code. Le hasard est celui du système : il ne se devine pas. */
export function newTableCode(): string {
  // Un octet couvre huit fois l'alphabet (31 × 8 = 248) : au-delà, on retire, pour qu'aucune lettre ne sorte plus souvent.
  let code = "";
  while (code.length < CODE_LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(CODE_LENGTH * 2))) {
      if (byte < ALPHABET.length * 8 && code.length < CODE_LENGTH) code += ALPHABET[byte % ALPHABET.length];
    }
  }
  return code;
}

interface Coded {
  number: number;
  /** Absent : une table créée avant les codes. Elle ne reçoit pas de commande tant qu'elle n'en a pas un. */
  code?: string;
}

/** « 12-k3f9x2 », ce qui suit `/t/` dans l'adresse. */
export function tableRef(table: Coded): string {
  return table.code ? `${table.number}-${table.code}` : String(table.number);
}

/** Retrouve la table d'une adresse. `null` si le numéro ou le code ne va pas. */
export function findTable<T extends Coded>(tables: T[], ref: string): T | null {
  const match = /^(\d{1,4})-([a-z0-9]{6})$/.exec(ref);
  if (!match) return null;
  const table = tables.find((entry) => entry.number === Number(match[1]));
  return table?.code === match[2] ? table : null;
}
