"use client";

import { CalendarX, CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { HomePanel } from "@/components/dashboard/HomePanel";
import { SPLIT_FILL, SplitBar } from "@/components/ui/SplitBar";
import type { DashboardOverview } from "@/lib/clients/types";

/**
 * «مرضاك»: the whole roster as one bar, by the direction each patient is going
 * (BR-14), with every number named under it and a tap from its patients. The
 * two groups nothing can be said about yet appear only when they hold someone.
 */
export function RosterCard({ overview }: { overview: DashboardOverview | null }) {
  const t = useTranslations("dashboardHome.roster");
  const tStats = useTranslations("clients.stats");
  const tAdherence = useTranslations("adherence");

  const judged = overview ? overview.stable + overview.declining + overview.stopped_logging : 0;
  const rest = overview ? Math.max(0, overview.total - judged) : 0;
  const pending = Math.min(rest, overview?.pending ?? 0);

  const parts = [
    { key: "stable", tone: "success", value: overview?.stable ?? 0, label: tStats("stable"), filter: "adherence=stable" },
    { key: "declining", tone: "warning", value: overview?.declining ?? 0, label: tStats("declining"), filter: "adherence=declining" },
    { key: "stopped", tone: "danger", value: overview?.stopped_logging ?? 0, label: tStats("stoppedLogging"), filter: "adherence=stopped_logging" },
    { key: "unclear", tone: "neutral", value: rest - pending, label: tAdherence("insufficient_data"), filter: null },
    { key: "pending", tone: "empty", value: pending, label: tAdherence("awaiting_first_login"), filter: "status=pending" },
  ] as const;
  const shown = parts.filter((part, i) => i < 3 || part.value > 0);

  return (
    <HomePanel title={t("title")} count={overview?.total} link={{ href: "/dashboard/patients", label: t("all") }}>
      <SplitBar parts={overview && [...parts]} />

      <ul className="-mx-2 grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-y-1">
        {shown.map(({ key, tone, value, label, filter }) => {
          const body = (
            <>
              {overview ? <span className="text-xl font-extrabold leading-tight tabular-nums text-ink">{value}</span> : <span className="my-0.5 h-5 w-7 animate-pulse rounded-chip bg-ink-muted/10" />}
              <span className="flex items-start gap-1.5 text-[13px] leading-snug text-ink-soft">
                <span className={`mt-1 size-2.5 shrink-0 rounded-full ${SPLIT_FILL[tone]}`} aria-hidden="true" />
                {label}
              </span>
            </>
          );
          return (
            <li key={key} className="flex">
              {filter ? (
                <Link href={`/dashboard/patients?${filter}`} className="flex min-w-0 flex-1 flex-col rounded-field px-2 py-1.5 transition-colors hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                  {body}
                </Link>
              ) : (
                <span className="flex min-w-0 flex-1 flex-col px-2 py-1.5">{body}</span>
              )}
            </li>
          );
        })}
      </ul>

      {!!overview?.active && (
        <p className="flex items-center gap-2 border-t border-divider pt-3 text-[13px] text-ink-soft">
          {overview.not_logged_today === 0 ? <CircleCheck size={17} strokeWidth={1.75} className="shrink-0 text-status-on-track" aria-hidden="true" /> : <CalendarX size={17} strokeWidth={1.75} className="shrink-0 text-ink-muted" aria-hidden="true" />}
          {t("notLogged", { count: overview.not_logged_today, number: String(overview.not_logged_today) })}
        </p>
      )}
    </HomePanel>
  );
}
