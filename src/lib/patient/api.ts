import { parseJson, type ApiResult, type Fetcher } from "@/lib/api";
import type { FoodPreferenceLists, HealthRecords, PatientNotice } from "./account";
import type { Appointment, AppointmentChannel, AppointmentType, Nutritionist, Post, QuickRequest, RequestReason, Review, Slots } from "./care";
import type { CheckinAnswers, PendingCheckin } from "./checkin";
import type { FoodLogPayload } from "./logFood";
import type { MealLogPayload } from "./logMeal";
import type { ConsentState, PatientFood, PatientMealLog, PatientPlan } from "./types";

/** The patient's own API (`me/*`), called with the patient session's `patientFetch`. */

export function getConsent(fetcher: Fetcher): Promise<ApiResult<ConsentState>> {
  return fetcher("/me/consent").then((res) => parseJson<ConsentState>(res));
}

export function acceptConsent(fetcher: Fetcher, version: string): Promise<ApiResult<ConsentState>> {
  return sendJson<ConsentState>(fetcher, "/me/consent", "POST", { version });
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
  return sendJson<PatientMealLog>(fetcher, "/me/meal-logs", "POST", payload);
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
  return sendJson<unknown>(fetcher, "/me/measurements", "POST", { weight_kg: weightKg, recorded_at: day });
}

/** `GET me/adherence` with the server's default window (the last 7 days); the percent is null when too few days were logged. */
export type PatientAdherence = { adherence_percent: number | null; logged_days?: number; window_days?: number; required_days?: number };

export function getAdherence(fetcher: Fetcher): Promise<ApiResult<PatientAdherence>> {
  return fetcher("/me/adherence").then((res) => parseJson<PatientAdherence>(res));
}

export type Measurement = { id: number; recorded_at: string; weight_kg: number | null };

/** Every reading, the clinic's and the patient's own, oldest first. */
export function getMeasurements(fetcher: Fetcher): Promise<ApiResult<Measurement[]>> {
  return fetcher("/me/measurements").then((res) => parseJson<Measurement[]>(res));
}

/** The explanation of the last weight change in the page's language (an older server sends `text_ar` alone), or null when the nutritionist has not shared it. */
export function getWeightInsight(fetcher: Fetcher): Promise<ApiResult<{ text?: string; text_ar: string } | null>> {
  return fetcher("/me/weight-insight").then((res) => parseJson<{ text?: string; text_ar: string } | null>(res));
}

/** The check-in waiting for an answer, or null. */
export function getCheckin(fetcher: Fetcher): Promise<ApiResult<PendingCheckin | null>> {
  return fetcher("/me/checkins/current").then((res) => parseJson<PendingCheckin | null>(res));
}

export function sendCheckin(fetcher: Fetcher, id: number, answers: CheckinAnswers): Promise<ApiResult<unknown>> {
  return sendJson(fetcher, `/me/checkins/${id}`, "POST", { answers });
}

export type Wellbeing = {
  date: string;
  sleep_hours: number | null;
  sleep_quality: "good" | "ok" | "poor" | null;
  stress: "low" | "medium" | "high" | null;
  mood: "good" | "ok" | "low" | null;
  note: string | null;
};

export function getWellbeing(fetcher: Fetcher, from: string, to: string): Promise<ApiResult<Wellbeing[]>> {
  return getList<Wellbeing>(fetcher, `/me/wellbeing?from=${from}&to=${to}`);
}

export function saveWellbeing(fetcher: Fetcher, { date, ...entry }: Wellbeing): Promise<ApiResult<unknown>> {
  return sendJson(fetcher, `/me/wellbeing/${date}`, "PUT", entry);
}

/** A JSON body to one of the patient's endpoints. */
export function sendJson<T = unknown>(fetcher: Fetcher, path: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body: unknown): Promise<ApiResult<T>> {
  return fetcher(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((res) => parseJson<T>(res));
}

/** A list the server may or may not wrap in `data` (resource collections do, plain arrays do not). */
async function getList<T>(fetcher: Fetcher, path: string): Promise<ApiResult<T[]>> {
  const result = await parseJson<{ data: T[] } | T[]>(await fetcher(path));
  if (!result.ok) return result;

  return { ok: true, data: Array.isArray(result.data) ? result.data : result.data.data };
}

export function getNutritionist(fetcher: Fetcher): Promise<ApiResult<Nutritionist>> {
  return fetcher("/me/nutritionist").then((res) => parseJson<Nutritionist>(res));
}

/** Newest first. Reading the list also marks the answers as seen. */
export const getRequests = (fetcher: Fetcher) => getList<QuickRequest>(fetcher, "/me/quick-requests");

export function sendRequest(fetcher: Fetcher, body: { reason: RequestReason; note: string | null; occasion_date: string | null }): Promise<ApiResult<unknown>> {
  return sendJson(fetcher, "/me/quick-requests", "POST", body);
}

/** The upcoming appointment(s), soonest first; the server allows one at a time. */
export const getAppointments = (fetcher: Fetcher) => getList<Appointment>(fetcher, "/me/appointments");

export function getSlots(fetcher: Fetcher, type: AppointmentType): Promise<ApiResult<Slots>> {
  return fetcher(`/me/appointments/slots?type=${type}`).then((res) => parseJson<Slots>(res));
}

export function bookAppointment(
  fetcher: Fetcher,
  body: { type: AppointmentType; starts_at: string; channel: AppointmentChannel; note: string | null }
): Promise<ApiResult<unknown>> {
  return sendJson(fetcher, "/me/appointments", "POST", body);
}

export function moveAppointment(fetcher: Fetcher, id: number, startsAt: string): Promise<ApiResult<unknown>> {
  return sendJson(fetcher, `/me/appointments/${id}`, "PATCH", { starts_at: startsAt });
}

export function cancelAppointment(fetcher: Fetcher, id: number): Promise<ApiResult<unknown>> {
  return sendJson(fetcher, `/me/appointments/${id}`, "DELETE", {});
}

export const getPosts = (fetcher: Fetcher) => getList<Post>(fetcher, "/me/posts");

export function markPostRead(fetcher: Fetcher, id: number): Promise<ApiResult<unknown>> {
  return sendJson(fetcher, `/me/posts/${id}/read`, "POST", {});
}

export const getReviews = (fetcher: Fetcher) => getList<Review>(fetcher, "/me/reviews");

export function acknowledgeReview(fetcher: Fetcher, id: number): Promise<ApiResult<unknown>> {
  return sendJson(fetcher, `/me/reviews/${id}/acknowledge`, "POST", {});
}

export function setTaskDone(fetcher: Fetcher, id: number, done: boolean): Promise<ApiResult<unknown>> {
  return sendJson(fetcher, `/me/tasks/${id}/done`, done ? "POST" : "DELETE", {});
}

export const getNotices = (fetcher: Fetcher) => getList<PatientNotice>(fetcher, "/me/notifications");

export function getUnreadCount(fetcher: Fetcher): Promise<ApiResult<{ unread: number }>> {
  return fetcher("/me/notifications/unread-count").then((res) => parseJson<{ unread: number }>(res));
}

/** One notification, or all of them. */
export function markNoticesRead(fetcher: Fetcher, id: number | "all"): Promise<ApiResult<unknown>> {
  return sendJson(fetcher, id === "all" ? "/me/notifications/read-all" : `/me/notifications/${id}/read`, "POST", {});
}

export function getHealthRecords(fetcher: Fetcher): Promise<ApiResult<HealthRecords>> {
  return fetcher("/me/health-profile").then((res) => parseJson<HealthRecords>(res));
}

export function getFoodPreferences(fetcher: Fetcher): Promise<ApiResult<FoodPreferenceLists>> {
  return fetcher("/me/food-preferences").then((res) => parseJson<FoodPreferenceLists>(res));
}

/** Replaces the patient's own lists (food ids); what the nutritionist recorded is never touched. */
export function saveFoodPreferences(fetcher: Fetcher, body: { likes: number[]; dislikes: number[] }): Promise<ApiResult<FoodPreferenceLists>> {
  return sendJson<FoodPreferenceLists>(fetcher, "/me/food-preferences", "PUT", body);
}

/** Permanent. True when the account is gone. */
export function deleteAccount(fetcher: Fetcher, password: string): Promise<ApiResult<unknown>> {
  return sendJson(fetcher, "/me/account", "DELETE", { password });
}
