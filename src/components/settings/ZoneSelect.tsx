"use client";

import { useTranslations } from "next-intl";
import { Select } from "@/components/ui/Select";
import { cityOf, zoneOffset } from "@/lib/timezones/api";

/**
 * X-01: a time-zone picker. Each option reads "Kuwait (GMT+3)"; a zone with no
 * translated name shows its city in English. `emptyLabel` adds a first "none" option.
 */
export function ZoneSelect({
  id,
  label,
  value,
  zones,
  emptyLabel,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  zones: string[];
  emptyLabel?: string;
  disabled?: boolean;
  onChange: (zone: string) => void;
}) {
  const t = useTranslations("timezones");

  return (
    <Select id={id} label={label} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
      {zones.map((zone) => (
        <option key={zone} value={zone}>
          {zoneName(t, zone)} ({zoneOffset(zone)})
        </option>
      ))}
    </Select>
  );
}

export function zoneName(t: ReturnType<typeof useTranslations<"timezones">>, zone: string): string {
  const key = `zones.${zone.replace(/\//g, "_")}`;
  return t.has(key as "zones.Asia_Gaza") ? t(key as "zones.Asia_Gaza") : cityOf(zone);
}
