import type { ClientStatus, LiveAdherenceStatus } from "@/lib/clients/types";

/**
 * A patient who has not signed in yet has logged nothing because they could
 * not, so the badge says they are waiting for a first login instead of the
 * "stopped logging" the adherence rule reports (audit FE-04).
 */
export function adherenceDisplay(
  clientStatus: ClientStatus,
  adherence: LiveAdherenceStatus,
): LiveAdherenceStatus | "awaiting_first_login" {
  return clientStatus === "pending" ? "awaiting_first_login" : adherence;
}

/**
 * The profile nudge (gender, WhatsApp) only shows once the nutritionist has
 * their first patient; before that the page has one job: add a patient.
 */
export function showProfileBanner(overview: { total: number; archived: number } | null): boolean {
  return overview !== null && overview.total + overview.archived > 0;
}
