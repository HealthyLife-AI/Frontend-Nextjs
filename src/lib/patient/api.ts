import { parseJson, type ApiResult, type Fetcher } from "@/lib/api";
import type { ConsentState, PatientMealLog, PatientPlan } from "./types";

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
