"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import { formatAgo } from "@/lib/format/ago";
import { formatListDateTime } from "@/lib/format/date";

export const ACTIVITY_TONE = { active: "success", away: "warning", stopped: "danger", none: "neutral" } as const;

/** How recently somebody used the platform. The server decides, with the same limits for a nutritionist and a patient. */
export type Activity = keyof typeof ACTIVITY_TONE;

/**
 * «آخر نشاط», of a nutritionist (for the admin) or of a patient (for their
 * nutritionist, and by file number for the admin): the state in a word, and how long ago. The exact time is in
 * the tooltip. It never says what was done.
 */
export function LastActive({ activity, at, align = "items-end md:items-start" }: { activity: Activity; at?: string | null; align?: string }) {
  const t = useTranslations("admin.activity");
  const tCommon = useTranslations("common");
  const locale = useLocale();

  return (
    <span className={`flex flex-col gap-1 ${align}`}>
      <Badge tone={ACTIVITY_TONE[activity]}>{t(activity)}</Badge>
      {at && (
        <time dateTime={at} title={formatListDateTime(at, locale, { today: tCommon("today"), yesterday: tCommon("yesterday") })} className="text-[13px] text-ink-soft">
          {formatAgo(at, locale)}
        </time>
      )}
    </span>
  );
}
