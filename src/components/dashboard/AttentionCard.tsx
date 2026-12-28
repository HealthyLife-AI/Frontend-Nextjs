"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AdherenceBadge } from "@/components/clients/AdherenceBadge";
import { AllGood, HomePanel } from "@/components/dashboard/HomePanel";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import type { Client } from "@/lib/clients/types";
import { formatAgo } from "@/lib/format/ago";

const SHOWN = 6;

type Props = {
  /** Null while they load. */
  clients: Client[] | null;
  /** How many there are in all: the server's number, not the length of a page of them. */
  total: number | null;
  /** Patients with an open important alert: they lead the list, and the rest keep the server's order (stopped, then declining). */
  importantIds: Set<number>;
};

/** «يحتاج انتباه»: who is slipping, and since when nothing was logged. */
export function AttentionCard({ clients, total, importantIds }: Props) {
  const t = useTranslations("dashboardHome.attention");
  const tHome = useTranslations("dashboardHome");
  const tAlerts = useTranslations("alerts");
  const locale = useLocale();
  const sorted = [...(clients ?? [])].sort((a, b) => Number(importantIds.has(b.id)) - Number(importantIds.has(a.id)));

  return (
    <HomePanel title={t("title")} count={total} link={{ href: "/dashboard/patients", label: tHome("viewAll") }}>
      {clients === null && <Skeleton rows={4} />}
      {clients?.length === 0 && <AllGood>{t("empty")}</AllGood>}

      {sorted.length > 0 && (
        <ul className="-mx-2 flex flex-col">
          {sorted.slice(0, SHOWN).map((client) => (
            <li key={client.id}>
              <Link href={`/dashboard/patients/${client.id}`} className="flex items-center gap-3 rounded-field px-2 py-2.5 transition-colors hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mkt-mint-bg text-sm font-bold text-mkt-teal-deep ring-1 ring-mkt-mint-border/60" aria-hidden="true">
                  {client.name.charAt(0)}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="break-words text-sm font-bold text-ink">{client.name}</span>
                  <span className="text-xs text-ink-muted">{client.last_logged_at ? t("lastLog", { ago: formatAgo(client.last_logged_at, locale) }) : t("noLog")}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1 sm:max-lg:flex-row xl:flex-row">
                  {importantIds.has(client.id) && <Badge tone="danger">{tAlerts("severityImportant")}</Badge>}
                  <AdherenceBadge status={client.adherence_status} clientStatus={client.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </HomePanel>
  );
}
