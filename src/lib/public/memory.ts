/*
 * Ce que le téléphone du client retient : l'addition ou la commande qu'il suit,
 * et le prénom qu'il a mis la dernière fois. Le stockage peut être fermé
 * (navigation privée) : on fait alors sans, rien ne casse.
 */

const HOUR = 60 * 60_000;
/** Une commande n'est plus « la sienne » le lendemain. */
const LASTS_MS = 4 * HOUR;

const listeners = new Set<() => void>();

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // Stockage fermé : le téléphone ne retient rien.
  }
  listeners.forEach((listener) => listener());
}

/** L'addition (ou la commande) que ce téléphone suit. */
export function currentOrder(slug: string): string | null {
  const [id, at] = (read(`commande:${slug}`) ?? "").split("|");
  return id && Date.now() - Number(at) < LASTS_MS ? id : null;
}
export const setCurrentOrder = (slug: string, id: string | null) => write(`commande:${slug}`, id && `${id}|${Date.now()}`);

/** Le prénom mis la dernière fois : proposé, jamais envoyé sans que la personne touche « OK ». */
export const lastName = () => read("prenom") ?? "";
export const setLastName = (name: string) => write("prenom", name || null);

/** Pour `useSyncExternalStore`. */
export function watchMemory(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
