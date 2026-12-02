const BOM = "\uFEFF";

/**
 * Une cellule de tableur. Une valeur qui commence comme une formule serait
 * exécutée par Excel à l'ouverture : une apostrophe l'en empêche.
 */
function cell(value: string | number): string {
  const text = typeof value === "number" ? String(value) : /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Un tableau pour Excel ou Google Sheets : point-virgule, et accents lus correctement. */
export function toCsv(header: string[], rows: (string | number)[][]): string {
  return BOM + [header, ...rows].map((row) => row.map(cell).join(";")).join("\r\n") + "\r\n";
}

export function csvResponse(name: string, header: string[], rows: (string | number)[][]): Response {
  const day = new Date().toISOString().slice(0, 10);
  return new Response(toCsv(header, rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

/** « 2026-12-01 » : une date que tous les tableurs comprennent. */
export const csvDay = (timestamp: number | null | undefined) => (timestamp ? new Date(timestamp).toISOString().slice(0, 10) : "");
