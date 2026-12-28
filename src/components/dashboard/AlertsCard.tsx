"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AlertIcon } from "@/components/alerts/AlertIcon";
import { AllGood, HomePanel } from "@/components/dashboard/HomePanel";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { alertHref } from "@/lib/alerts/href";
import { localizedAlertMessage } from "@/lib/alerts/message";
import type { Alert } from "@/lib/alerts/types";
import { formatAgo } from "@/lib/format/ago";

/** «أحدث التنبيهات»: the latest unread ones (null while they load): to whom, what, how long ago. Each opens where it is answered. */
export function AlertsCard({ alerts }: { alerts: Alert[] | null }) {
  const t = useTranslations("dashboardHome.alerts");
  const tHome = useTranslations("dashboardHome");
  const tAlerts = useTranslations("alerts");
  const tMessage = useTranslations("alerts.message");
  const locale = useLocale();

  return (
    <HomePanel title={t("title")} link={{ href: "/dashboard/alerts", label: tHome("viewAll") }}>
      {alerts === null && <Skeleton rows={4} />}
      {alerts?.length === 0 && <AllGood>{t("empty")}</AllGood>}

      {!!alerts?.length && (
        <ul className="-mx-2 flex flex-col">
          {alerts.map((alert) => (
            <li key={alert.id}>
              <Link href={alertHref(alert)} className="flex items-start gap-3 rounded-field px-2 py-2.5 transition-colors hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                <AlertIcon type={alert.type} className="size-10" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-start justify-between gap-2">
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="break-words text-sm font-bold text-ink">{alert.subscriber_name}</span>
                      {alert.severity === "important" && <Badge tone="danger">{tAlerts("severityImportant")}</Badge>}
                    </span>
                    <time dateTime={alert.created_at} className="shrink-0 pt-0.5 text-xs text-ink-muted">
                      {formatAgo(alert.created_at, locale)}
                    </time>
                  </span>
                  <span className="text-[13px] leading-relaxed text-ink-soft">{localizedAlertMessage(alert, tMessage)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </HomePanel>
  );
}
