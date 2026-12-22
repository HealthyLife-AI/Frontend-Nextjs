"use client";

import { useSyncExternalStore } from "react";
import { isoDate } from "@/lib/patient/today";

function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** Today as YYYY-MM-DD; changes by itself at midnight, since an installed web app can stay open for days. */
export function useToday(): string {
  const read = () => isoDate(new Date());
  return useSyncExternalStore(subscribe, read, read);
}
