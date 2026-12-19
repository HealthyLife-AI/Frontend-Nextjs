/**
 * The patient's weight entry and its summary. No imports, so `npm test` runs it as is.
 */

/** A typed weight in kg (1–500, as the API accepts), or null. Accepts Arabic-Indic digits and `,` / `٫` decimals. */
export function parseWeight(raw: string): number | null {
  const latin = raw
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[,٫]/g, ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(latin)) return null;
  const value = Number(latin);

  return value >= 1 && value <= 500 ? value : null;
}

type Reading = { recorded_at: string; weight_kg: number | null };

/** Latest reading and the change since the first (null with a single reading), oldest-first input. */
export function weightSummary(trend: Reading[]): { latest: number; latestDate: string; change: number | null } | null {
  const readings = trend.filter((r): r is { recorded_at: string; weight_kg: number } => r.weight_kg !== null);
  if (readings.length === 0) return null;
  const first = readings[0];
  const last = readings[readings.length - 1];

  return {
    latest: last.weight_kg,
    latestDate: last.recorded_at,
    change: readings.length > 1 ? Math.round((last.weight_kg - first.weight_kg) * 10) / 10 : null,
  };
}
