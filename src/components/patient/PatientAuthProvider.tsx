"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { parseJson, type ApiResult } from "@/lib/api";
import type { AuthSession, AuthUser } from "@/lib/auth/types";
import { patientCache } from "@/lib/patient/cache";
import { renewSession, type Renewal } from "@/lib/auth/renewSession";
import { singleFlight } from "@/lib/auth/singleFlight";
import { withRateLimitRetry } from "@/lib/rateLimit";

/** `unreachable`: as in AuthProvider, the server did not answer, so the session was not refused. */
type Status = "loading" | "authenticated" | "unauthenticated" | "unreachable";

export type PatientLoginResult = { ok: true } | { ok: false; status: number; code: string | null };

type PatientAuthValue = {
  user: AuthUser | null;
  status: Status;
  login: (username: string, password: string) => Promise<PatientLoginResult>;
  logout: () => Promise<void>;
  /** After `unreachable`: asks the server again whose session this is. */
  retry: () => void;
  /** Saves a new password and keeps this device signed in with the new tokens. */
  changePassword: (current: string, next: string) => Promise<ApiResult<unknown>>;
  /** Calls the patient's own `me/*` API with the patient token; refreshes once on a 401 (a 503 when the server cannot be asked for a new one). */
  patientFetch: (path: string, init?: RequestInit) => Promise<Response>;
};

const LARAVEL_API_URL = process.env.NEXT_PUBLIC_LARAVEL_API_URL ?? "";

const PatientAuthContext = createContext<PatientAuthValue | null>(null);

/** Single-use token: requests that meet an expired session together share one refresh. */
const refreshPatient = singleFlight(() =>
  renewSession(() => withRateLimitRetry(() => fetch("/api/patient/auth/refresh", { method: "POST" })))
);

/**
 * The patient web session (mobile Safari first). Same model as AuthProvider,
 * on its own cookie: the refresh token stays HttpOnly behind
 * `/api/patient/auth/*`, the access token lives in memory only. Kept apart
 * from the dashboard session so a nutritionist and a patient on one browser
 * never share a token, and a patient token never reaches a dashboard page.
 * Here too only a refused token signs anyone out (lib/auth/renewSession).
 */
export function PatientAuthProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const tokenRef = useRef<string | null>(null);
  const bootstrapStartedRef = useRef(false);

  const refresh = useCallback(async () => {
    const renewal = await refreshPatient();
    if (renewal.outcome === "renewed") tokenRef.current = renewal.accessToken;
    return renewal;
  }, []);

  const signOut = useCallback(() => {
    patientCache.clear();
    tokenRef.current = null;
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  /** What a renewal says about who is signed in, on a page load and on `retry`. */
  const applyRenewal = useCallback(
    (renewal: Renewal) => {
      const found = renewal.outcome === "renewed" ? renewal.user : null;

      if (found?.role === "client") {
        setUser(found);
        setStatus("authenticated");
      } else if (found || renewal.outcome === "refused") signOut();
      // The server did not answer, or could not say who this is. A sign-in that went through meanwhile stands.
      else setStatus((current) => (current === "loading" ? "unreachable" : current));
    },
    [signOut]
  );

  useEffect(() => {
    // Single-use rotating refresh token: one bootstrap per mount (see AuthProvider).
    if (bootstrapStartedRef.current) return;
    bootstrapStartedRef.current = true;

    refresh().then(applyRenewal);
  }, [refresh, applyRenewal]);

  const retry = useCallback(() => {
    setStatus("loading");
    refresh().then(applyRenewal);
  }, [refresh, applyRenewal]);

  const patientFetch = useCallback(
    async (path: string, init: RequestInit = {}): Promise<Response> => {
      const send = (token: string) =>
        withRateLimitRetry(() =>
          fetch(`${LARAVEL_API_URL}${path}`, {
            ...init,
            headers: { Accept: "application/json", "Accept-Language": locale, ...init.headers, Authorization: `Bearer ${token}` },
          })
        );

      const current = tokenRef.current;
      const first = current ? await send(current) : null;
      if (first && first.status !== 401) return first;

      // Another request may have renewed it while this one waited.
      if (tokenRef.current && tokenRef.current !== current) return send(tokenRef.current);

      const renewal = await refresh();
      if (renewal.outcome === "renewed") return send(renewal.accessToken);

      // Nobody refused this person: the screen says it did not load, and trying again asks again.
      if (renewal.outcome === "unreachable") return new Response(JSON.stringify({ message: "The server did not answer." }), { status: 503 });

      signOut();
      return first ?? new Response(JSON.stringify({ message: "Unauthenticated." }), { status: 401 });
    },
    [locale, refresh, signOut]
  );

  const login = useCallback(async (username: string, password: string): Promise<PatientLoginResult> => {
    let res: Response;
    try {
      res = await fetch("/api/patient/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
    } catch {
      return { ok: false, status: 0, code: null };
    }

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.access_token) return { ok: false, status: res.ok ? 502 : res.status, code: data?.code ?? null };

    patientCache.clear();
    tokenRef.current = data.access_token;
    setUser(data.user);
    setStatus("authenticated");

    return { ok: true };
  }, []);

  const changePassword = useCallback(
    async (current: string, next: string): Promise<ApiResult<unknown>> => {
      const send = (token: string | null) =>
        fetch("/api/patient/auth/password", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token ?? ""}` },
          body: JSON.stringify({ current_password: current, password: next }),
        });
      let res = await send(tokenRef.current);
      if (res.status === 401) {
        const renewal = await refresh();
        if (renewal.outcome === "renewed") res = await send(renewal.accessToken);
      }
      const result = await parseJson<AuthSession>(res);
      if (result.ok) {
        tokenRef.current = result.data.access_token;
        setUser(result.data.user);
      }

      return result;
    },
    [refresh]
  );

  const logout = useCallback(async () => {
    await fetch("/api/patient/auth/logout", { method: "POST" }).catch(() => null);
    signOut();
  }, [signOut]);

  return (
    <PatientAuthContext.Provider value={{ user, status, login, logout, retry, changePassword, patientFetch }}>{children}</PatientAuthContext.Provider>
  );
}

export function usePatientAuth(): PatientAuthValue {
  const ctx = useContext(PatientAuthContext);
  if (!ctx) throw new Error("usePatientAuth must be used within PatientAuthProvider");
  return ctx;
}
