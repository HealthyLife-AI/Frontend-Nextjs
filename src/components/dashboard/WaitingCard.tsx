"use client";

import { ChevronLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/** Each is null until it is known. */
type Props = { requests: number | null; proposals: number | null; alerts: number | null };

/**
 * «بانتظارك»: what only the nutritionist can close, each a tap from where it
 * is closed. Three cells across a phone, rows beside the day from `lg`. A zero
 * goes quiet; it does not disappear, so each keeps its place.
 */
export function WaitingCard({ requests, proposals, alerts }: Props) {
  const t = useTranslations("dashboardHome.waiting");
  const items = [
    { key: "requests", href: "/dashboard/requests", count: requests },
    { key: "proposals", href: "/dashboard/alerts#proposals", count: proposals },
    { key: "alerts", href: "/dashboard/alerts?is_read=false", count: alerts },
  ] as const;

  return (
    <section aria-labelledby="waiting-title" className="flex min-w-0 flex-col lg:rounded-panel lg:border lg:border-border/70 lg:bg-card lg:p-3 lg:shadow-panel">
      <h2 id="waiting-title" className="px-2 pb-2 pt-1 text-base font-bold text-ink max-lg:sr-only">
        {t("title")}
      </h2>
      <ul className="grid flex-1 grid-cols-3 gap-2.5 lg:grid-cols-1 lg:gap-0 lg:divide-y lg:divide-divider">
        {items.map(({ key, href, count }) => (
          <li key={key} className="flex lg:py-1">
            <Link
              href={href}
              className="flex min-w-0 flex-1 items-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 max-lg:flex-col max-lg:items-start max-lg:gap-0.5 max-lg:rounded-field max-lg:border max-lg:border-border/70 max-lg:bg-card max-lg:p-3 max-lg:shadow-panel lg:rounded-field lg:px-2 lg:py-2.5 lg:hover:bg-mkt-mint-bg/70"
            >
              <span
                className={`flex shrink-0 text-2xl font-extrabold leading-none tabular-nums lg:size-11 lg:items-center lg:justify-center lg:rounded-xl lg:text-lg ${
                  count ? "text-mkt-teal-deep lg:bg-mkt-mint-bg lg:ring-1 lg:ring-inset lg:ring-mkt-mint-border" : "text-ink-muted lg:bg-canvas"
                }`}
              >
                {count ?? <span className="h-6 w-6 animate-pulse rounded-chip bg-ink-muted/10" />}
              </span>
              <span className={`min-w-0 flex-1 text-[13px] leading-snug lg:text-sm ${count ? "font-semibold text-ink" : "text-ink-muted"}`}>{t(key)}</span>
              <ChevronLeft size={18} strokeWidth={1.75} className="shrink-0 text-ink-muted max-lg:hidden ltr:rotate-180" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
