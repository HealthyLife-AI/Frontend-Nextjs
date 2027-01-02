import { type Fetcher, parseJson } from "@/lib/api";

/**
 * X-01 (audit §10b): the zone a patient's days are cut in. Mirrors
 * `GET|PUT /clients/{id}/timezone` and the `timezone` field of
 * `PUT /me/nutritionist-profile` in the backend's API_CONTRACT.md.
 */
export type PatientTimezone = {
  /** The nutritionist's override for this patient; null = none. */
  timezone: string | null;
  /** Sent by the patient's phone; null before the app first syncs. */
  phone_timezone: string | null;
  clinic_timezone: string | null;
  /** The zone actually in use (override → phone → clinic → server). */
  effective_timezone: string;
};

/** Zones offered first; any other IANA zone (the browser's, a saved one) is added to the list. */
export const COMMON_ZONES = [
  "Asia/Gaza",
  "Asia/Hebron",
  "Asia/Jerusalem",
  "Asia/Amman",
  "Asia/Aden",
  "Asia/Kuwait",
  "Asia/Riyadh",
  "Asia/Qatar",
  "Asia/Bahrain",
  "Asia/Dubai",
  "Asia/Muscat",
  "Asia/Baghdad",
  "Asia/Beirut",
  "Asia/Damascus",
  "Africa/Cairo",
  "Europe/Istanbul",
  "Europe/London",
  "Europe/Dublin",
  "Europe/Lisbon",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Rome",
  "Europe/Amsterdam",
  "Europe/Brussels",
  "Europe/Zurich",
  "Europe/Vienna",
  "Europe/Copenhagen",
  "Europe/Oslo",
  "Europe/Stockholm",
  "Europe/Warsaw",
  "Europe/Athens",
  "Europe/Helsinki",
] as const;

export function browserZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
  } catch {
    return null;
  }
}

/** "Buenos Aires" of "America/Argentina/Buenos_Aires", for a zone with no name of its own in the messages. */
export function cityOf(zone: string): string {
  return zone.slice(zone.lastIndexOf("/") + 1).replace(/_/g, " ");
}

/** "GMT+3" for the zone right now, in Latin digits. */
export function zoneOffset(zone: string): string {
  try {
    const part = new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "shortOffset" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName");
    return part?.value ?? "";
  } catch {
    return "";
  }
}

/** The common zones plus any extra ones (deduplicated, extras first so a saved zone is never missing). */
export function zoneChoices(...extra: (string | null | undefined)[]): string[] {
  const list: string[] = [];
  for (const z of [...extra, ...COMMON_ZONES]) {
    if (z && !list.includes(z)) list.push(z);
  }
  return list;
}

export const getPatientTimezone = (f: Fetcher, id: string | number) =>
  f(`/clients/${id}/timezone`).then((r) => parseJson<PatientTimezone>(r));

export const savePatientTimezone = (f: Fetcher, id: string | number, timezone: string | null) =>
  f(`/clients/${id}/timezone`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ timezone }),
  }).then((r) => parseJson<PatientTimezone>(r));

/** Only `timezone` is sent; the backend leaves omitted profile fields as they are. */
export const saveClinicTimezone = (f: Fetcher, timezone: string | null) =>
  f("/me/nutritionist-profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ timezone }),
  }).then((r) => parseJson<{ timezone: string | null }>(r));
