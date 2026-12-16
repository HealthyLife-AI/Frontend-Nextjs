"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { getAvailability } from "@/lib/appointments/api";

let cached: Promise<string | null> | null = null;

/**
 * X-01 (audit §10b, appointments): the zone the nutritionist's availability and appointments
 * are in (`timezone` on GET /me/availability). Appointment times are formatted in it, not in
 * the browser's zone, so a nutritionist travelling still reads her clinic's times. Fetched
 * once per page load; undefined while loading, null if it failed (then the browser zone is used).
 */
export function useClinicZone(): string | null | undefined {
  const { authorizedFetch } = useAuth();
  const [zone, setZone] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    cached ??= getAvailability(authorizedFetch).then((r) => (r.ok ? r.data.timezone : null));
    cached.then((z) => {
      if (!cancelled) setZone(z);
    });
    return () => {
      cancelled = true;
    };
  }, [authorizedFetch]);

  return zone;
}
