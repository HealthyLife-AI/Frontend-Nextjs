import { NextRequest, NextResponse } from "next/server";
import { laravelFetch } from "@/lib/auth/api";
import { setRefreshCookie } from "@/lib/auth/session";
import type { AuthSession } from "@/lib/auth/types";
import { PATIENT_REFRESH_COOKIE, PATIENT_ROLE } from "@/lib/patient/access";

/**
 * Changes the patient's password. It runs here, not from the browser,
 * because the API answers with a new token pair (every earlier one stops
 * working) and the refresh token may only live in the HttpOnly cookie.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { current_password?: unknown; password?: unknown } | null;

  const { ok, status, data } = await laravelFetch<AuthSession & { refresh_token: string }>("/me/password", {
    method: "PUT",
    headers: { Authorization: request.headers.get("Authorization") ?? "" },
    body: JSON.stringify({ current_password: body?.current_password, password: body?.password, password_confirmation: body?.password }),
  });

  if (!ok) return NextResponse.json(data, { status });
  if (!data?.access_token || !data.refresh_token || data.user?.role !== PATIENT_ROLE) {
    return NextResponse.json({ message: "The sign-in service did not answer properly." }, { status: 502 });
  }

  const response = NextResponse.json<AuthSession>({ user: data.user, access_token: data.access_token, expires_in: data.expires_in });
  setRefreshCookie(response, data.refresh_token, PATIENT_REFRESH_COOKIE);

  return response;
}
