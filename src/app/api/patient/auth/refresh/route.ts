import { NextRequest, NextResponse } from "next/server";
import { laravelFetch } from "@/lib/auth/api";
import { clearRefreshCookie, setRefreshCookie } from "@/lib/auth/session";
import type { AuthUser } from "@/lib/auth/types";
import { PATIENT_REFRESH_COOKIE } from "@/lib/patient/access";

type RefreshResponse = { access_token: string; refresh_token: string; expires_in: number };

/**
 * The patient session's refresh, on its own cookie (same rotation and 429
 * handling as `/api/auth/refresh`). The cookie is only ever set for a patient
 * account by `/api/patient/auth/login`.
 */
export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(PATIENT_REFRESH_COOKIE)?.value;

  if (!refreshToken) {
    return NextResponse.json({ message: "No session." }, { status: 401 });
  }

  const { ok, status, data } = await laravelFetch<RefreshResponse>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  if (status === 429) {
    return NextResponse.json(data, { status });
  }

  if (!ok || !data) {
    const response = NextResponse.json(data, { status });
    clearRefreshCookie(response, PATIENT_REFRESH_COOKIE);
    return response;
  }

  // As in `/api/auth/refresh`: one round trip for the browser instead of two.
  const me = await laravelFetch<AuthUser>("/auth/me", { headers: { Authorization: `Bearer ${data.access_token}` } }).catch(() => null);

  const response = NextResponse.json({ access_token: data.access_token, expires_in: data.expires_in, user: me?.ok ? me.data : null });
  setRefreshCookie(response, data.refresh_token, PATIENT_REFRESH_COOKIE);

  return response;
}
