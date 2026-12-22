import { parseJson, type ApiResult, type Fetcher } from "@/lib/api";
import type { FoodLogPayload } from "./logFood";
import type { MealLogPayload } from "./logMeal";
import type { ConsentState, PatientFood, PatientMealLog, PatientPlan } from "./types";

/** The patient's own API (`me/*`), called with the patient session's `patientFetch`. */

export function getConsent(fetcher: Fetcher): Promise<ApiResult<ConsentState>> {
  return fetcher("/me/consent").then((res) => parseJson<ConsentState>(res));
}

export function acceptConsent(fetcher: Fetcher, version: string): Promise<ApiResult<ConsentState>> {
  return fetcher("/me/consent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ version }),
  }).then((res) => parseJson<ConsentState>(res));
}

/** The active plan, or null when there is none yet (204). */
export async function getPlan(fetcher: Fetcher): Promise<ApiResult<PatientPlan | null>> {
  const res = await fetcher("/me/meal-plan");
  if (res.status === 204) return { ok: true, data: null };

  return parseJson<PatientPlan>(res);
}

/** The logs of one day (up to three pages of 15, newest first). */
export async function getLogsForDay(fetcher: Fetcher, day: string): Promise<ApiResult<PatientMealLog[]>> {
  const logs: PatientMealLog[] = [];

  for (let page = 1; page <= 3; page++) {
    const result = await fetcher(`/me/meal-logs?from=${day}&to=${day}&page=${page}`).then((res) =>
      parseJson<{ data: PatientMealLog[]; meta?: { last_page?: number } }>(res)
    );
    if (!result.ok) return result;
    logs.push(...result.data.data);
    if ((result.data.meta?.last_page ?? 1) <= page) break;
  }

  return { ok: true, data: logs };
}

export function logMealItem(fetcher: Fetcher, payload: MealLogPayload | FoodLogPayload): Promise<ApiResult<PatientMealLog>> {
  return fetcher("/me/meal-logs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then((res) => parseJson<PatientMealLog>(res));
}

/** Foods matching what the patient typed; their nutritionist's own foods come first. */
export async function searchFoods(fetcher: Fetcher, query: string): Promise<ApiResult<PatientFood[]>> {
  const result = await parseJson<{ data: PatientFood[] }>(await fetcher(`/foods/search?q=${encodeURIComponent(query)}`));

  return result.ok ? { ok: true, data: result.data.data } : result;
}

/** The patient's latest logs of any day, newest first. */
export async function getLatestLogs(fetcher: Fetcher): Promise<ApiResult<PatientMealLog[]>> {
  const result = await parseJson<{ data: PatientMealLog[] }>(await fetcher("/me/meal-logs"));

  return result.ok ? { ok: true, data: result.data.data } : result;
}

/** Removes one of the patient's own logs; true also when it is already gone. */
export async function deleteMealLog(fetcher: Fetcher, id: number): Promise<boolean> {
  const res = await fetcher(`/me/meal-logs/${id}`, { method: "DELETE" });

  return res.ok || res.status === 404;
}

/** A recipe's photo, read with the patient token (the server only serves it behind auth). Null when there is none. */
export async function getRecipePhoto(fetcher: Fetcher, foodId: number): Promise<Blob | null> {
  const res = await fetcher(`/foods/${foodId}/recipe-photo`, { headers: { Accept: "image/*" } });

  return res.ok ? res.blob() : null;
}

/** The patient's weight for a day (one reading per day: re-sending updates it). */
export function logWeight(fetcher: Fetcher, weightKg: number, day: string): Promise<ApiResult<unknown>> {
  return fetcher("/me/measurements", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ weight_kg: weightKg, recorded_at: day }),
  }).then((res) => parseJson<unknown>(res));
}

export type PatientProgress = { weight_trend: { recorded_at: string; weight_kg: number | null }[] };

/** `GET me/adherence` with the server's default window (the last 7 days). */
export function getAdherence(fetcher: Fetcher): Promise<ApiResult<{ adherence_percent: number | null }>> {
  return fetcher("/me/adherence").then((res) => parseJson<{ adherence_percent: number | null }>(res));
}

/** `GET me/progress` for a window; only the weight series is used here. */
export function getProgress(fetcher: Fetcher, from: string, to: string): Promise<ApiResult<PatientProgress>> {
  return fetcher(`/me/progress?from=${from}&to=${to}`).then((res) => parseJson<PatientProgress>(res));
}
