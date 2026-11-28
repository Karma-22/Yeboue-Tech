/** Découpe un nom affiché (« Awa Marie Koné ») en prénom et nom : le premier mot, puis le reste. */
export function splitName(displayName: string | null | undefined): { firstName: string; lastName: string } {
  const [firstName = "", ...rest] = (displayName ?? "").trim().split(/\s+/);
  return { firstName, lastName: rest.join(" ") };
}
