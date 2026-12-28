"use client";

import { useSyncExternalStore } from "react";
import { everyMinute } from "@/components/ui/useMinute";
import { isoDate } from "@/lib/patient/today";

/** Today as YYYY-MM-DD; changes by itself at midnight, since an installed web app can stay open for days. */
export function useToday(): string {
  const read = () => isoDate(new Date());
  return useSyncExternalStore(everyMinute, read, read);
}
