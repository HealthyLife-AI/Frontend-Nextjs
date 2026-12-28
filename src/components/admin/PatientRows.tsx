"use client";

import { UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { LastActive } from "@/components/ui/LastActive";
import type { AdminPatient } from "@/lib/admin/api";
import { formatDay } from "@/lib/format/date";

/** Where a name's first letter stands for other people. A patient is a file number here, so the mark is the same for all. */
function Mark() {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-mkt-mint-bg to-mkt-sky/40 text-mkt-teal-deep ring-1 ring-mkt-mint-border/60" aria-hidden="true">
      <UserRound size={18} strokeWidth={1.75} />
    </span>
  );
}

/**
 * Which patients still use the app, for the admin: the file number, whose
 * patient it is, and a time. Who they are stays with their nutritionist, so
 * there is no name here and nothing opens.
 */
export function PatientTable({ patients }: { patients: AdminPatient[] }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const added = (p: AdminPatient) => (p.created_at ? formatDay(p.created_at.slice(0, 10), locale) : "—");

  return (
    <>
      <ul className="divide-y divide-divider md:hidden">
        {patients.map((p) => (
          <li key={p.id} className="flex items-start gap-3 px-4 py-4">
            <Mark />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-bold tabular-nums leading-snug text-ink">
                <bdi>{p.code}</bdi>
              </span>
              <span className="break-words text-sm text-ink-soft">{p.nutritionist.name}</span>
              <span className="text-xs text-ink-muted">
                {t("colAdded")}: {added(p)}
              </span>
            </div>
            <div className="shrink-0">
              <LastActive activity={p.activity} at={p.last_active_at} />
            </div>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border/70 bg-mkt-mint-bg/60 text-xs font-bold text-mkt-teal-deep">
              <th className="px-5 py-3.5 text-start">{t("colFile")}</th>
              <th className="px-3 py-3.5 text-start">{t("colName")}</th>
              <th className="px-3 py-3.5 text-start">{t("colLastActive")}</th>
              <th className="px-5 py-3.5 text-start">{t("colAdded")}</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id} className="border-b border-divider last:border-0 hover:bg-mkt-mint-bg/40">
                <td className="whitespace-nowrap px-5 py-3">
                  <span className="flex items-center gap-3">
                    <Mark />
                    <bdi className="font-bold tabular-nums text-ink">{p.code}</bdi>
                  </span>
                </td>
                <td className="px-3 py-3 text-ink-soft">{p.nutritionist.name}</td>
                <td className="whitespace-nowrap px-3 py-3">
                  <LastActive activity={p.activity} at={p.last_active_at} />
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-ink-muted">{added(p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
