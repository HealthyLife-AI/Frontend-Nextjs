/**
 * Patient web access: who may hold a patient session, which pages need one,
 * and how each sign-in refusal is worded. No imports, so `npm test` runs it
 * as plain TypeScript.
 */

/** The only role a patient web session is issued to (a nutritionist or admin token is refused). */
export const PATIENT_ROLE = "client";

/** The patient session's own refresh cookie, apart from the dashboard's `hl_refresh`. */
export const PATIENT_REFRESH_COOKIE = "hl_patient_refresh";

const LOCALES = ["ar", "en"];

/** A patient page that needs a session: `/{locale}/patient` and below, except its sign-in page. */
export function isPatientAppPath(pathname: string): boolean {
  const [, locale, section, page] = pathname.split("/");

  return LOCALES.includes(locale) && section === "patient" && page !== "login";
}

export type LoginFailureKey =
  | "invalidCredentials"
  | "locked"
  | "followUpEnded"
  | "notPatient"
  | "tooMany"
  | "offline"
  | "generic";

/** The message key for a refused sign-in; status 0 means the request never reached the server. */
export function loginFailureKey(status: number, code: string | null | undefined): LoginFailureKey {
  if (status === 0) return "offline";
  if (status === 401 || status === 422) return "invalidCredentials";
  if (status === 423) return "locked";
  if (status === 429) return "tooMany";
  if (status === 403 && code === "follow_up_ended") return "followUpEnded";
  if (status === 403 && code === "not_a_patient") return "notPatient";

  return "generic";
}
