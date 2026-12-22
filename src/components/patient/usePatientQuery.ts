"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import type { ApiResult, Fetcher } from "@/lib/api";
import { patientCache, type Entry } from "@/lib/patient/cache";
import { usePatientAuth } from "./PatientAuthProvider";

const FRESH_MS = 20_000;

/**
 * One patient API answer: what is stored shows at once, and refreshes when
 * the screen opens or the phone comes back to it. `loading` is only the very
 * first time; `error` can come with older `data` still worth showing.
 */
export function usePatientQuery<T>(key: string, loader: (fetcher: Fetcher) => Promise<ApiResult<T>>) {
  const { patientFetch } = usePatientAuth();
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  const entry = useSyncExternalStore<Entry<T>>(
    patientCache.subscribe,
    () => patientCache.get<T>(key),
    () => patientCache.get<T>(key)
  );
  const reload = useCallback(() => patientCache.load(key, () => loaderRef.current(patientFetch), 0), [key, patientFetch]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") patientCache.load(key, () => loaderRef.current(patientFetch), FRESH_MS);
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [key, patientFetch]);

  return { data: entry.data, error: entry.error, loading: entry.data === undefined && entry.error === null, reload };
}
