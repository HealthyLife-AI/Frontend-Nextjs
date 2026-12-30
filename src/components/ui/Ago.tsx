"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatAgo } from "@/lib/format/ago";
import { formatListDateTime } from "@/lib/format/date";

/** How long ago something happened, the way it is said. The exact time is in the tooltip. */
export function Ago({ at, className }: { at: string; className?: string }) {
  const t = useTranslations("common");
  const locale = useLocale();

  return (
    <time dateTime={at} title={formatListDateTime(at, locale, { today: t("today"), yesterday: t("yesterday") })} className={className}>
      {formatAgo(at, locale)}
    </time>
  );
}
