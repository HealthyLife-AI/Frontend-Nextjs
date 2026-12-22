"use client";

import { useLocale, useTranslations } from "next-intl";
import { plotWeights } from "@/lib/patient/chart";
import { formatNumber, formatShortDate } from "@/lib/patient/names";

const W = 320;
const H = 120;

/**
 * The patient's weight over time, sized for a phone (the dashboard's chart
 * is drawn for a wide card and its labels are unreadable here). Time runs
 * left to right in both languages, like the dashboard's.
 */
export function WeightChart({ readings }: { readings: { recorded_at: string; weight_kg: number }[] }) {
  const t = useTranslations("patient.progress");
  const locale = useLocale();
  const { points } = plotWeights(readings, W, H);
  const first = points[0];
  const last = points[points.length - 1];
  const line = points.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join("");
  const kg = (value: number) => t("kg", { value: formatNumber(value, locale) });

  return (
    <figure dir="ltr" className="flex flex-col gap-2">
      <svg
        viewBox={`-8 -10 ${W + 16} ${H + 20}`}
        className="w-full"
        role="img"
        aria-label={t("chartLabel", { from: kg(first.weight_kg), to: kg(last.weight_kg), count: points.length })}
      >
        <path d={`${line}L${last.x},${H + 10}L${first.x},${H + 10}Z`} className="fill-primary/8" />
        <path d={line} fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" className="stroke-primary" />
        {points.map((p) => (
          <circle key={p.recorded_at} cx={p.x} cy={p.y} r={p === last ? 6 : 3} strokeWidth="2" className={p === last ? "fill-primary stroke-card" : "fill-card stroke-primary"} />
        ))}
      </svg>
      <figcaption className="flex justify-between text-xs text-ink-muted">
        <span dir="auto">{formatShortDate(first.recorded_at, locale)}</span>
        <span dir="auto">{formatShortDate(last.recorded_at, locale)}</span>
      </figcaption>
    </figure>
  );
}
