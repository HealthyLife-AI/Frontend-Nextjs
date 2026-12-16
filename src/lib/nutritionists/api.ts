import { type Fetcher, parseJson } from "@/lib/api";
import type { NutritionistProfile, NutritionistProfileInput } from "./types";

/**
 * No route-bound id on either call — the profile is resolved from the
 * JWT, so there is nothing here to point at another nutritionist's
 * profile with. The row is created lazily on first read, so a GET never
 * 404s for a freshly registered account.
 */
export function getNutritionistProfile(fetcher: Fetcher) {
  return fetcher("/me/nutritionist-profile").then((res) => parseJson<NutritionistProfile>(res));
}

export function saveNutritionistProfile(fetcher: Fetcher, payload: NutritionistProfileInput) {
  return fetcher("/me/nutritionist-profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then((res) => parseJson<NutritionistProfile>(res));
}

/**
 * FE-14: deletes the caller's own account. The one confirmation the
 * nutritionist typed is sent as both `password` and `confirm_email`: the
 * server accepts the password, or the email for an account created by
 * Google sign-in (which has no password she knows). 409 bodies carry a
 * `code` (`nutritionist_has_patients` with `patients`, or `admin_account`).
 */
export function deleteOwnAccount(fetcher: Fetcher, confirmation: string) {
  return fetcher("/me/nutritionist-account", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: confirmation, confirm_email: confirmation }),
  }).then((res) => parseJson<null>(res));
}
