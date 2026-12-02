/** Aplatit un objet : `{ prices: { menu: 1 } }` devient `prices.menu : 1`. */
function flat(value: object, prefix = ""): [string, string][] {
  return Object.entries(value).flatMap(([key, inner]): [string, string][] =>
    inner && typeof inner === "object" && !Array.isArray(inner) ? flat(inner as object, `${prefix}${key}.`) : [[`${prefix}${key}`, String(inner ?? "aucun")]],
  );
}

/** Seulement ce qui change entre deux réglages, en clair, pour que le journal se lise. */
export function differences(before: object, after: object): { before: string; after: string } {
  const old = new Map(flat(before));
  const changed = flat(after).filter(([key, value]) => old.get(key) !== value);
  return {
    before: changed.map(([key]) => `${key} : ${old.get(key) ?? "aucun"}`).join(" ; "),
    after: changed.map(([key, value]) => `${key} : ${value}`).join(" ; "),
  };
}
