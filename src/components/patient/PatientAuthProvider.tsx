"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { parseJson, type ApiResult } from "@/lib/api";
import type { AuthSession, AuthUser } from "@/lib/auth/types";
import { patientCache } from "@/lib/patient/cache";
import { singleFlight } from "@/lib/auth/singleFlight";
import { withRateLimitRetry } from "@/lib/rateLimit";

type Status = "loading" | "authenticated" | "unauthenticated";

export type PatientLoginResult = { ok: true } | { ok: false; status: number; code: string | null };

type PatientAuthValue = {
  user: AuthUser | null;
  status: Status;
  login: (username: string, password: string) => Promise<PatientLoginResult>;
  logout: () => Promise<void>;
  /** Saves a new password and keeps this device signed in with the new tokens. */
  changePassword: (current: string, next: string) => Promise<ApiResult<unknown>>;
  /** Calls the patient's own `me/*` API with the patient token; refreshes once on a 401. */
  patientFetch: (path: string, init?: RequestInit) => Promise<Response>;
};

const LARAVEL_API_URL = process.env.NEXT_PUBLIC_LARAVEL_API_URL ?? "";

const PatientAuthContext = createContext<PatientAuthValue | null>(null);

/** Single-use token: requests that meet an expired session together share one refresh. */
const refreshPatient = singleFlight(async (): Promise<{ token: string; user: AuthUser | null } | null> => {
  try {
    const res = await withRateLimitRetry(() => fetch("/api/patient/auth/refresh", { method: "POST" }));
    if (!res.ok) return null;
    const { access_token: token, user } = await res.json();
    return { token, user: user ?? null };
  } catch {
    return null;
  }
});

/**
 * The patient web session (mobile Safari first). Same model as AuthProvider,
 * on its own cookie: the refresh token stays HttpOnly behind
 * `/api/patient/auth/*`, the access token lives in memory only. Kept apart
 * from the dashboard session so a nutritionist and a patient on one browser
 * never share a token, and a patient token never reaches a dashboard page.
 */
export function PatientAuthProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const tokenRef = useRef<string | null>(null);
  const bootstrapStartedRef = useRef(false);

  const refresh = useCallback(async (): Promise<string | null> => {
    const fresh = await refreshPatient();
    if (fresh) tokenRef.current = fresh.token;
    return fresh?.token ?? null;
  }, []);

  useEffect(() => {
    // Single-use rotating refresh token: one bootstrap per mount (see AuthProvider).
    if (bootstrapStartedRef.current) return;
    bootstrapStartedRef.current = true;

    refreshPatient().then((fresh) => {
      const found = fresh?.user?.role === "client" ? fresh.user : null;
      tokenRef.current = fresh?.token ?? null;
      setUser(found);
      setStatus(found ? "authenticated" : "unauthenticated");
    });
  }, []);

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
      const fresh = tokenRef.current !== current ? tokenRef.current : await refresh();
      if (!fresh) {
        patientCache.clear();
        setUser(null);
        setStatus("unauthenticated");
        return first ?? new Response(JSON.stringify({ message: "Unauthenticated." }), { status: 401 });
      }

      return send(fresh);
    },
    [locale, refresh]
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
      if (res.status === 401) res = await send(await refresh());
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
    patientCache.clear();
    tokenRef.current = null;
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  return (
    <PatientAuthContext.Provider value={{ user, status, login, logout, changePassword, patientFetch }}>{children}</PatientAuthContext.Provider>
  );
}

export function usePatientAuth(): PatientAuthValue {
  const ctx = useContext(PatientAuthContext);
  if (!ctx) throw new Error("usePatientAuth must be used within PatientAuthProvider");
  return ctx;
}
