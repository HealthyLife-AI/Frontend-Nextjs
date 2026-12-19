import { NextRequest, NextResponse } from "next/server";
import { laravelFetch } from "@/lib/auth/api";
import { setRefreshCookie } from "@/lib/auth/session";
import type { AuthSession } from "@/lib/auth/types";
import { PATIENT_REFRESH_COOKIE, PATIENT_ROLE } from "@/lib/patient/access";

type LoginResponse = AuthSession & { refresh_token: string };

/**
 * Patient web sign-in: the same `POST /auth/login` (username + password) the
 * app uses. Only a patient account gets a session here: any other role's new
 * refresh token is revoked at once and the answer is 403 `not_a_patient`, so
 * a nutritionist's credentials never open the patient pages. Refusals from
 * the API (401, 423, 403 `follow_up_ended`, 429) are passed on as they are.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { username?: unknown; password?: unknown } | null;

  const { ok, status, data } = await laravelFetch<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username: body?.username, password: body?.password }),
  });

  if (!ok) {
    return NextResponse.json(data, { status });
  }

  // A 200 without a token pair (a proxy page, a PHP error) is not a session.
  if (!data?.access_token || !data.refresh_token || !data.user) {
    return NextResponse.json({ message: "The sign-in service did not answer properly." }, { status: 502 });
  }

  if (data.user.role !== PATIENT_ROLE) {
    await laravelFetch("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refresh_token: data.refresh_token }),
    });

    return NextResponse.json({ message: "This sign-in is for patients.", code: "not_a_patient" }, { status: 403 });
  }

  const response = NextResponse.json<AuthSession>(
    { user: data.user, access_token: data.access_token, expires_in: data.expires_in },
    { status }
  );
  setRefreshCookie(response, data.refresh_token, PATIENT_REFRESH_COOKIE);

  return response;
}
