"use client";

import { useTranslations } from "next-intl";
import { Users, ShieldCheck, TrendingDown, CalendarX, BellOff } from "lucide-react";
import { StatTile } from "./StatTile";
import type { DashboardOverview } from "@/lib/clients/types";

/**
 * The five overview tiles, shared by the Home overview and the Patients
 * roster — extracted so the two screens can't drift into two different
 * tile sets for the same numbers. Deliberately used on both: Home asks
 * "who needs me today" and Patients is the full roster, but the
 * headline counts are the same counts either way.
 *
 * `overview` is null while it loads: the tiles keep their place, so the
 * page below them does not jump when the numbers arrive.
 */
export function DashboardStatTiles({ overview }: { overview: DashboardOverview | null }) {
  const t = useTranslations("clients.stats");

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-5 [&>:last-child]:max-lg:col-span-2">
      <StatTile icon={Users} value={overview?.total ?? null} label={t("total")} tone="primary" />
      <StatTile icon={ShieldCheck} value={overview?.stable ?? null} label={t("stable")} tone="success" />
      <StatTile icon={TrendingDown} value={overview?.declining ?? null} label={t("declining")} tone="warning" />
      <StatTile icon={CalendarX} value={overview?.stopped_logging ?? null} label={t("stoppedLogging")} tone="danger" />
      <StatTile icon={BellOff} value={overview?.not_logged_today ?? null} label={t("notLoggedToday")} tone="primary" />
    </div>
  );
}
