"use client";

import { useTranslations } from "next-intl";
import { SPLIT_FILL, SplitBar } from "@/components/ui/SplitBar";
import { NUTRITIONIST_ACTIVITIES, type NutritionistActivity } from "@/lib/admin/api";

export const ACTIVITY_TONE = { active: "success", away: "warning", stopped: "danger", none: "neutral" } as const;

/**
 * Who is going and who stopped, in one line: the bar shows the split, and the
 * buttons under it name each part with its number and list only that part.
 * The counts are the whole platform's (the server's), not this page's rows.
 */
export function ActivityFilter({
  counts,
  days,
  value,
  onChange,
}: {
  /** null while the first answer loads. */
  counts: Record<NutritionistActivity, number> | null;
  days: { active: number; away: number } | null;
  value: NutritionistActivity | null;
  onChange: (next: NutritionistActivity | null) => void;
}) {
  const t = useTranslations("admin");
  const total = counts && NUTRITIONIST_ACTIVITIES.reduce((sum, key) => sum + counts[key], 0);
  // "No sign-in" is rare: its button is there only when it holds someone.
  const shown = NUTRITIONIST_ACTIVITIES.filter((key) => key !== "none" || !!counts?.none || value === "none");

  const button = (key: NutritionistActivity | null, count: number | null) => {
    const selected = value === key;
    return (
      <button
        key={key ?? "all"}
        type="button"
        aria-pressed={selected}
        onClick={() => onChange(key)}
        className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
          selected ? "border-primary bg-mkt-mint-bg text-mkt-teal-deep" : "border-border text-ink-soft hover:border-primary/40 hover:bg-canvas"
        }`}
      >
        {key && <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${SPLIT_FILL[ACTIVITY_TONE[key]]}`} aria-hidden="true" />}
        {t(`activity.${key ?? "all"}`)}
        <span className="tabular-nums text-ink">{count === null ? <span className="inline-block h-3.5 w-5 animate-pulse rounded-chip bg-ink-muted/10 align-middle" aria-hidden="true" /> : count}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <SplitBar parts={counts && NUTRITIONIST_ACTIVITIES.map((key) => ({ key, value: counts[key], tone: ACTIVITY_TONE[key] }))} />
      <div role="group" aria-label={t("activityFilter")} className="flex flex-wrap gap-2">
        {button(null, total)}
        {shown.map((key) => button(key, counts && counts[key]))}
      </div>
      {days && (
        <p className="text-xs leading-relaxed text-ink-muted">
          {t("activityHint", { activeCount: days.active, active: String(days.active), awayCount: days.away, away: String(days.away) })}
        </p>
      )}
    </div>
  );
}
