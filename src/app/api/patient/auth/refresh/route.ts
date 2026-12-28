import { NextRequest, NextResponse } from "next/server";
import { laravelFetch } from "@/lib/auth/api";
import { endsSession } from "@/lib/auth/renewSession";
import { clearRefreshCookie, setRefreshCookie } from "@/lib/auth/session";
import type { AuthUser } from "@/lib/auth/types";
import { PATIENT_REFRESH_COOKIE } from "@/lib/patient/access";

type RefreshResponse = { access_token: string; refresh_token: string; expires_in: number };

/**
 * The patient session's refresh, on its own cookie (same rotation as
 * `/api/auth/refresh`, and the cookie is cleared only when the API refuses the
 * token). The cookie is only ever set for a patient account by
 * `/api/patient/auth/login`.
 */
export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(PATIENT_REFRESH_COOKIE)?.value;

  if (!refreshToken) {
    return NextResponse.json({ message: "No session." }, { status: 401 });
  }

  const answer = await laravelFetch<RefreshResponse>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refresh_token: refreshToken }),
  }).catch(() => null);

  if (answer && endsSession(answer.status)) {
    const response = NextResponse.json(answer.data, { status: answer.status });
    clearRefreshCookie(response, PATIENT_REFRESH_COOKIE);
    return response;
  }

  if (answer?.status === 429) {
    return NextResponse.json(answer.data, { status: 429 });
  }

  const data = answer?.ok ? answer.data : null;
  if (!data?.access_token || !data.refresh_token) {
    return NextResponse.json({ message: "The session could not be renewed right now." }, { status: 503 });
  }

  // As in `/api/auth/refresh`: one round trip for the browser instead of two.
  const me = await laravelFetch<AuthUser>("/auth/me", { headers: { Authorization: `Bearer ${data.access_token}` } }).catch(() => null);

  const response = NextResponse.json({ access_token: data.access_token, expires_in: data.expires_in, user: me?.ok ? me.data : null });
  setRefreshCookie(response, data.refresh_token, PATIENT_REFRESH_COOKIE);

  return response;
}
