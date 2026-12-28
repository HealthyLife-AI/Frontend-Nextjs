"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import type { AuthUser } from "@/lib/auth/types";
import { renewSession, type Renewal } from "@/lib/auth/renewSession";
import { singleFlight } from "@/lib/auth/singleFlight";
import { announce, withRateLimitRetry } from "@/lib/rateLimit";
import { remembered } from "@/lib/remembered";

/** `unreachable`: the server did not answer, so nobody knows who this is. The session was not refused. */
type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "unreachable";

type AuthState = {
  user: AuthUser | null;
  status: AuthStatus;
};

export type AuthActionError = {
  ok: false;
  status: number;
  message: string;
  /** Present on a 423 lockout response (FR-04). */
  lockedUntil?: string;
  /** Present on a 422 validation response (field -> messages). */
  fieldErrors?: Record<string, string[]>;
};

type AuthActionResult = { ok: true } | AuthActionError;

type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  /** The language of the verification e-mail (BE-17). */
  locale?: string;
  /** The terms version shown on the sign-up screen; the server records its acceptance (FE-01). */
  terms_version?: string;
};

type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<AuthActionResult>;
  register: (payload: RegisterPayload) => Promise<AuthActionResult>;
  /** "Continue with Google" — `accessToken` comes from Google Identity Services (GoogleButton). */
  loginWithGoogle: (accessToken: string, termsVersion?: string) => Promise<AuthActionResult>;
  logout: () => Promise<void>;
  /** After `unreachable`: asks the server again whose session this is. */
  retry: () => void;
  /**
   * Call Laravel's data API directly (clients, health profiles, foods,
   * dashboard — NOT the auth endpoints, which stay behind the BFF proxy
   * so the refresh token never reaches the browser). Attaches the
   * current access token; on a 401 (token just expired mid-session —
   * they're short-lived, 15 min by default) transparently refreshes once
   * and retries, so an active user is never forced to re-login just
   * because they kept a tab open. When the server cannot be asked for the
   * new token, the call gets a 503 and the session stays as it is.
   */
  authorizedFetch: (path: string, init?: RequestInit) => Promise<Response>;
};

const LARAVEL_API_URL = process.env.NEXT_PUBLIC_LARAVEL_API_URL ?? "";

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * The signed-in session of this tab. It outlives the component, so signing in
 * (one layout) and landing on the dashboard (another), or changing language,
 * continues at once instead of asking the server who this is again. Memory
 * only, like everything about the session.
 */
let session: { user: AuthUser; accessToken: string } | null = null;

const refreshSession = singleFlight(async () => {
  const renewal = await renewSession(() => withRateLimitRetry(() => fetch("/api/auth/refresh", { method: "POST" })));
  if (session && renewal.outcome === "renewed") session = { ...session, accessToken: renewal.accessToken };
  return renewal;
});

/** For a call that never reached the API: the shape of the API's own refusals. */
function jsonResponse(status: number, message: string): Response {
  return new Response(JSON.stringify({ message }), { status, headers: { "Content-Type": "application/json" } });
}

async function parseError(res: Response): Promise<AuthActionError> {
  const data = await res.json().catch(() => null);

  return {
    ok: false,
    status: res.status,
    message: data?.message ?? "Something went wrong.",
    lockedUntil: data?.locked_until,
    fieldErrors: data?.errors,
  };
}

/**
 * Session lives here and nowhere else on the client: the access token is
 * kept in memory only (never localStorage — see lib/auth/session.ts for
 * why), so this component's mount always starts from `status: "loading"`
 * and silently re-derives the session from the HttpOnly refresh cookie
 * via `/api/auth/refresh`, unless this tab already holds one (`session`).
 *
 * Only a refused token signs anyone out (lib/auth/renewSession). When the
 * server did not answer, even after the retries, a page load ends in
 * `unreachable` (AppShell says so and offers `retry`), and an open page keeps
 * its session: the call that needed the token gets a 503.
 *
 * "This component's mount" happens more often than a hard page reload:
 * `[locale]/layout.tsx` (where this lives) remounts whenever the
 * `[locale]` route param changes — e.g. the locale switcher going from
 * `/en/dashboard` to `/ar/dashboard`. React's dev-mode StrictMode then
 * double-invokes that mount's effect. Since the refresh token is
 * single-use and rotates (FR-05), two concurrent `/api/auth/refresh`
 * calls sharing the same starting cookie is exactly the "reused token"
 * shape the backend's theft-detection reacts to: the first rotates the
 * cookie and succeeds, the second — still holding the pre-rotation
 * cookie because both were dispatched before either got a response —
 * gets treated as a replay and revokes the *entire* session, including
 * the one the first call just legitimately established.
 *
 * `AbortController` does not fix this: aborting only tells the page to
 * stop waiting on a response, it doesn't un-send a request that already
 * left for a same-machine round trip, so both requests still reach the
 * API and the collision still happens server-side either way. The actual
 * fix is `bootstrapStartedRef`: it makes every invocation of this effect
 * after the first one a complete no-op — no fetch call at all — for a
 * given mount, however many times StrictMode (or anything else) invokes
 * the effect for it.
 *
 * Deliberately no `cancelled`/cleanup flag guarding the async chain
 * itself: StrictMode's mount→cleanup→mount dance runs that cleanup
 * *before* the still-in-flight fetch from the surviving chain resolves,
 * so a naive `cancelled = true` in cleanup discards that chain's own
 * result — the one real request succeeds server-side but the app never
 * applies it and sits on "loading" forever. React 18+ made this safe to
 * skip: calling `setState` after a real unmount is a silent no-op, not a
 * warning or a leak, so there's nothing to guard against.
 *
 * (An earlier version of this file also had an `explicitActionRef` meant
 * to let a manual login/register win over a stale in-flight bootstrap
 * call. That ref never resets, so a bootstrap run that starts *after* a
 * login has already happened — exactly the locale-switch remount case
 * above — would see it already `true` and bail out right after rotating
 * the refresh cookie, before ever calling `/me`: same "stuck on loading"
 * symptom, different cause. Removed; the dedupe guard above is the fix
 * that actually matters, and this component doesn't need a second one.)
 *
 * (Not handled: two browser tabs both silently refreshing around the
 * same time would still race each other, since each tab is a separate
 * instance of this component with no shared coordination. Out of scope
 * for Sprint 1 — would need a cross-tab lock, e.g. BroadcastChannel, to
 * close properly.)
 *
 * Sprint 2 adds `authorizedFetch` for DATA endpoints (clients, health
 * profiles, foods, dashboard), called directly against Laravel rather
 * than through a BFF proxy like the auth endpoints. Deliberate: those
 * pages need a Server Component to fetch server-side to be fast, but
 * Next.js forbids mutating cookies during a Server Component render —
 * only a Server Action or Route Handler can — so there's no way to
 * rotate-and-persist the refresh cookie from there. Rather than build a
 * fragile workaround, data fetching stays client-side, consistent with
 * how login/register already work, using the token this component
 * already holds in memory.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const t = useTranslations("auth.unreachable");
  const [state, setState] = useState<AuthState>(() =>
    session ? { user: session.user, status: "authenticated" } : { user: null, status: "loading" }
  );

  const bootstrapStartedRef = useRef(false);

  const applySession = useCallback((accessToken: string, user: AuthUser) => {
    if (session?.user.id !== user.id) remembered.clear();
    session = { accessToken, user };
    setState({ user, status: "authenticated" });
  }, []);

  const clearSession = useCallback(() => {
    remembered.clear();
    session = null;
    setState({ user: null, status: "unauthenticated" });
  }, []);

  /** What a renewal says about who is signed in, on a page load and on `retry`. */
  const applyRenewal = useCallback(
    (renewal: Renewal) => {
      if (renewal.outcome === "refused") clearSession();
      else if (renewal.outcome === "renewed" && renewal.user) applySession(renewal.accessToken, renewal.user);
      // The server did not answer, or could not say who this is. A sign-in that went through meanwhile stands.
      else setState((current) => (current.status === "loading" ? { user: null, status: "unreachable" } : current));
    },
    [applySession, clearSession]
  );

  useEffect(() => {
    // Second (or later) invocation of this same mount's effect: the
    // first one already owns the (only) real fetch chain below.
    if (bootstrapStartedRef.current) return;
    bootstrapStartedRef.current = true;
    if (session) return;

    // The refresh answers with the user as well (see the route), so a
    // reload costs the browser one round trip before its data, not two.
    refreshSession().then(applyRenewal);
  }, [applyRenewal]);

  const retry = useCallback(() => {
    setState({ user: null, status: "loading" });
    refreshSession().then(applyRenewal);
  }, [applyRenewal]);

  // Never changes while the page is open (the token is read when a call is
  // made), so a renewed token does not make every screen load again.
  const authorizedFetch = useCallback(
    async (path: string, init: RequestInit = {}): Promise<Response> => {
      const isWrite = init.method !== undefined && init.method !== "GET";
      // A write can change any list: nothing shown before it is worth keeping.
      if (isWrite) remembered.clear();

      // FE-16: a 429 is retried after Retry-After (lib/rateLimit), never handed
      // to the page as if the list were empty.
      const doRequest = (token: string) =>
        withRateLimitRetry(() =>
          fetch(`${LARAVEL_API_URL}${path}`, {
            ...init,
            // The language the dashboard shows, so the API answers its refusals in it (BE-17).
            headers: { "Accept-Language": locale, ...init.headers, Authorization: `Bearer ${token}` },
          })
        );

      let response: Response | undefined;

      const used = session?.accessToken;
      if (used) {
        response = await doRequest(used);
        if (response.status !== 401) return response;
      }

      // No token yet, or the API just rejected it as expired (they're
      // short-lived by design) — refresh once and retry. A call that was
      // answered late finds the token another one already renewed.
      const renewed = session?.accessToken;
      if (renewed && renewed !== used) return doRequest(renewed);

      const renewal = await refreshSession();
      if (renewal.outcome === "renewed") return doRequest(renewal.accessToken);

      // Nobody refused this person: they stay signed in, and the next call asks
      // again. A form shows the message; a list that stays empty needs the banner.
      if (renewal.outcome === "unreachable") {
        if (!isWrite) announce("unreachable");
        return jsonResponse(503, t("message"));
      }

      clearSession();

      return response ?? jsonResponse(401, "Unauthenticated.");
    },
    [clearSession, locale, t]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) return parseError(res);

      const data = await res.json();
      applySession(data.access_token, data.user);

      return { ok: true };
    },
    [applySession]
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<AuthActionResult> => {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) return parseError(res);

      const data = await res.json();
      applySession(data.access_token, data.user);

      return { ok: true };
    },
    [applySession]
  );

  const loginWithGoogle = useCallback(
    async (accessToken: string, termsVersion?: string): Promise<AuthActionResult> => {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(termsVersion ? { access_token: accessToken, terms_version: termsVersion } : { access_token: accessToken }),
      });

      if (!res.ok) return parseError(res);

      const data = await res.json();
      applySession(data.access_token, data.user);

      return { ok: true };
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider value={{ ...state, login, register, loginWithGoogle, logout, retry, authorizedFetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return ctx;
}
