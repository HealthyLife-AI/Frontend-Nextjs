"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { parseJson, type ApiResult } from "@/lib/api";
import { notReached, renew, sendWithSession, type SessionStatus } from "@/lib/auth/renewal";
import type { AuthSession, AuthUser } from "@/lib/auth/types";
import { patientCache } from "@/lib/patient/cache";
import { singleFlight } from "@/lib/auth/singleFlight";
import { withRateLimitRetry } from "@/lib/rateLimit";

export type PatientLoginResult = { ok: true } | { ok: false; status: number; code: string | null };

type PatientAuthValue = {
  user: AuthUser | null;
  status: SessionStatus;
  login: (username: string, password: string) => Promise<PatientLoginResult>;
  logout: () => Promise<void>;
  /** Asks again whose session this is, while `status` is "unreachable". */
  reconnect: () => Promise<void>;
  /** Saves a new password and keeps this device signed in with the new tokens. */
  changePassword: (current: string, next: string) => Promise<ApiResult<unknown>>;
  /** Calls the patient's own `me/*` API with the patient token; refreshes once on a 401. */
  patientFetch: (path: string, init?: RequestInit) => Promise<Response>;
};

const LARAVEL_API_URL = process.env.NEXT_PUBLIC_LARAVEL_API_URL ?? "";

const PatientAuthContext = createContext<PatientAuthValue | null>(null);

/** Single-use token: requests that meet an expired session together share one refresh. */
const refreshPatient = singleFlight(() => renew(() => withRateLimitRetry(() => fetch("/api/patient/auth/refresh", { method: "POST" }))));

/**
 * The patient web session (mobile Safari first). Same model as AuthProvider,
 * on its own cookie: the refresh token stays HttpOnly behind
 * `/api/patient/auth/*`, the access token lives in memory only, and only the
 * server's refusal signs anyone out. Kept apart from the dashboard session so
 * a nutritionist and a patient on one browser never share a token, and a
 * patient token never reaches a dashboard page.
 */
export function PatientAuthProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const callFailed = useTranslations("connection")("callFailed");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<SessionStatus>("loading");
  const tokenRef = useRef<string | null>(null);
  const bootstrapStartedRef = useRef(false);

  const applySession = useCallback((accessToken: string, signedIn: AuthUser) => {
    tokenRef.current = accessToken;
    setUser(signedIn);
    setStatus("authenticated");
  }, []);

  const clearSession = useCallback(() => {
    patientCache.clear();
    tokenRef.current = null;
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const reconnect = useCallback(
    () =>
      refreshPatient().then((result) => {
        if (tokenRef.current) return; // signed in while this was asking
        const found = result.kind === "renewed" ? result.user : null;
        if (result.kind === "renewed" && found?.role === "client") applySession(result.accessToken, found);
        else if (result.kind === "refused" || found) clearSession();
        else setStatus("unreachable");
      }),
    [applySession, clearSession]
  );

  useEffect(() => {
    // Single-use rotating refresh token: one bootstrap per mount (see AuthProvider).
    if (bootstrapStartedRef.current) return;
    bootstrapStartedRef.current = true;
    void reconnect();
  }, [reconnect]);

  const withSession = useCallback(
    (send: (token: string) => Promise<Response>) =>
      sendWithSession(send, {
        token: () => tokenRef.current,
        // Several calls may wait for the one renewal; each finds its token here.
        renew: async () => {
          const result = await refreshPatient();
          if (result.kind === "renewed") tokenRef.current = result.accessToken;
          return result;
        },
        refused: clearSession,
        unreachable: () => notReached(callFailed),
      }),
    [callFailed, clearSession]
  );

  const patientFetch = useCallback(
    (path: string, init: RequestInit = {}): Promise<Response> =>
      withSession((token) =>
        withRateLimitRetry(() =>
          fetch(`${LARAVEL_API_URL}${path}`, {
            ...init,
            headers: { Accept: "application/json", "Accept-Language": locale, ...init.headers, Authorization: `Bearer ${token}` },
          })
        )
      ),
    [locale, withSession]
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
    applySession(data.access_token, data.user);

    return { ok: true };
  }, [applySession]);

  const changePassword = useCallback(
    async (current: string, next: string): Promise<ApiResult<unknown>> => {
      const res = await withSession((token) =>
        fetch("/api/patient/auth/password", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ current_password: current, password: next }),
        })
      );
      const result = await parseJson<AuthSession>(res);
      if (result.ok) applySession(result.data.access_token, result.data.user);

      return result;
    },
    [applySession, withSession]
  );

  const logout = useCallback(async () => {
    await fetch("/api/patient/auth/logout", { method: "POST" }).catch(() => null);
    clearSession();
  }, [clearSession]);

  return (
    <PatientAuthContext.Provider value={{ user, status, login, logout, reconnect, changePassword, patientFetch }}>{children}</PatientAuthContext.Provider>
  );
}

export function usePatientAuth(): PatientAuthValue {
  const ctx = useContext(PatientAuthContext);
  if (!ctx) throw new Error("usePatientAuth must be used within PatientAuthProvider");
  return ctx;
}
