import { NextResponse, type NextRequest } from "next/server";
import { laravelFetch } from "@/lib/auth/api";
import { isRefusal } from "@/lib/auth/renewal";
import { clearRefreshCookie, setRefreshCookie } from "@/lib/auth/session";
import type { AuthUser } from "@/lib/auth/types";

type RefreshResponse = { access_token: string; refresh_token: string; expires_in: number };

/**
 * FR-05: exchanges the HttpOnly refresh cookie for a new access token, rotating
 * the cookie. The dashboard and the patient's pages each have theirs, on their
 * own cookie; both call it when a page loads (the access token lives only in
 * memory) and when that token expires.
 *
 * The cookie is cleared only when the API refuses the token (expired, revoked,
 * or reused: see RefreshTokenService::rotate). An error, a throttle (FE-16) or
 * no answer leaves it: a release used to sign out whoever was renewing then.
 */
export function refreshRoute(cookie: string) {
  return async function POST(request: NextRequest) {
    const refreshToken = request.cookies.get(cookie)?.value;

    if (!refreshToken) {
      return NextResponse.json({ message: "No session." }, { status: 401 });
    }

    const answer = await laravelFetch<RefreshResponse>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
    }).catch(() => null);

    if (!answer?.ok || !answer.data?.access_token) {
      const status = answer && !answer.ok ? answer.status : 503;
      const response = NextResponse.json(answer?.data ?? { message: "The server could not be reached." }, { status });
      if (isRefusal(status)) clearRefreshCookie(response, cookie);
      return response;
    }

    const { access_token, refresh_token, expires_in } = answer.data;
    // Who this is, asked from here so the browser waits for one answer instead
    // of two. The new token is saved below whatever this says.
    const me = await laravelFetch<AuthUser>("/auth/me", { headers: { Authorization: `Bearer ${access_token}` } }).catch(() => null);

    const response = NextResponse.json({ access_token, expires_in, user: me?.ok ? me.data : null });
    setRefreshCookie(response, refresh_token, cookie);

    return response;
  };
}
