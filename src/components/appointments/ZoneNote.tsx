"use client";

import { useTranslations } from "next-intl";
import { zoneName } from "@/components/settings/ZoneSelect";
import { zoneOffset } from "@/lib/timezones/api";

/** "Times in Kuwait time (GMT+3)": shown wherever appointment times are listed (X-01). */
export function ZoneNote({ zone }: { zone: string | null | undefined }) {
  const t = useTranslations("timezones");
  if (!zone) return null;

  return <p className="text-xs text-ink-muted">{t("appointmentTimesIn", { zone: zoneName(t, zone), offset: zoneOffset(zone) })}</p>;
}
