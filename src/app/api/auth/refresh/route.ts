import { NextRequest, NextResponse } from "next/server";
import { laravelFetch } from "@/lib/auth/api";
import { endsSession } from "@/lib/auth/renewSession";
import type { AuthUser } from "@/lib/auth/types";
import {
  REFRESH_TOKEN_COOKIE,
  clearRefreshCookie,
  setRefreshCookie,
} from "@/lib/auth/session";
type RefreshResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
};

/**
 * FR-05: exchange the HttpOnly refresh cookie for a new access token,
 * rotating the cookie. AuthProvider calls this once on mount to silently
 * re-establish a session after a hard page reload (the access token lives
 * only in memory, so a reload always loses it). If the cookie is invalid,
 * expired, or reused (see RefreshTokenService::rotate on the backend —
 * reuse revokes the whole session family), it's cleared here too. It is kept
 * whenever the API did not get to judge it: throttled, failing or out of reach.
 */
export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  if (!refreshToken) {
    return NextResponse.json({ message: "No session." }, { status: 401 });
  }

  const answer = await laravelFetch<RefreshResponse>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refresh_token: refreshToken }),
  }).catch(() => null);

  if (answer && endsSession(answer.status)) {
    const response = NextResponse.json(answer.data, { status: answer.status });
    clearRefreshCookie(response);
    return response;
  }

  // FE-16: a throttled refresh never reached the controller, so the token is
  // still good. Keep the cookie and pass the 429 on; the client waits and
  // retries (lib/rateLimit) instead of being signed out.
  if (answer?.status === 429) {
    return NextResponse.json(answer.data, { status: 429 });
  }

  // A 5xx, a gateway's own page or no answer at all says nothing about the
  // token either: the cookie stays and the client asks again (renewSession).
  const data = answer?.ok ? answer.data : null;
  if (!data?.access_token || !data.refresh_token) {
    return NextResponse.json({ message: "The session could not be renewed right now." }, { status: 503 });
  }

  // Who this is, asked from here so the browser waits for one answer instead
  // of two. The new token is saved below whatever this says.
  const me = await laravelFetch<AuthUser>("/auth/me", { headers: { Authorization: `Bearer ${data.access_token}` } }).catch(() => null);

  const response = NextResponse.json({
    access_token: data.access_token,
    expires_in: data.expires_in,
    user: me?.ok ? me.data : null,
  });

  setRefreshCookie(response, data.refresh_token);

  return response;
}
