"use client";

import { useTranslations } from "next-intl";
import { Ago } from "@/components/ui/Ago";
import { Badge } from "@/components/ui/Badge";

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

  return (
    <span className={`flex flex-col gap-1 ${align}`}>
      <Badge tone={ACTIVITY_TONE[activity]}>{t(activity)}</Badge>
      {at && <Ago at={at} className="text-[13px] text-ink-soft" />}
    </span>
  );
}
