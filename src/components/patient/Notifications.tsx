"use client";

import { BellOff } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { getNotices, markNoticesRead } from "@/lib/patient/api";
import { notificationPath, type PatientNotice } from "@/lib/patient/account";
import { patientCache } from "@/lib/patient/cache";
import { formatShortDate } from "@/lib/patient/names";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, PatientEmpty, PatientError, PatientSkeleton, PatientTitle } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";

/** The latest notifications; a tap marks one read and opens what it is about. */
export function Notifications() {
  const t = useTranslations("patient.notifications");
  const locale = useLocale();
  const router = useRouter();
  const { patientFetch } = usePatientAuth();
  const notices = usePatientQuery("notices", getNotices);

  if (notices.data === undefined) return notices.error ? <PatientError error={notices.error} onRetry={notices.reload} /> : <PatientSkeleton rows={5} />;
  const unread = notices.data.filter((n) => n.read_at === null).length;

  /** Shown as read at once; the next refresh brings the server's own answer if this did not reach it. */
  function markRead(id: number | "all") {
    const at = new Date().toISOString();
    patientCache.set<PatientNotice[]>("notices", (current) => current.map((n) => (n.read_at === null && (id === "all" || n.id === id) ? { ...n, read_at: at } : n)));
    patientCache.set<{ unread: number }>("unread", (current) => ({ unread: id === "all" ? 0 : Math.max(0, current.unread - 1) }));
    markNoticesRead(patientFetch, id).catch(() => null);
  }

  return (
    <main className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <PatientTitle title={t("title")} back="/patient/account" />
        {unread > 0 && (
          <button type="button" onClick={() => markRead("all")} className="min-h-11 shrink-0 px-2 text-sm font-semibold text-mkt-teal-deep">
            {t("readAll")}
          </button>
        )}
      </div>
      {notices.data.length === 0 && <PatientEmpty icon={BellOff} title={t("empty")} />}
      {notices.data.length > 0 && (
        <ul className={`${CARD} divide-y divide-divider overflow-hidden`}>
          {notices.data.map((notice) => (
            <li key={notice.id}>
              <button
                type="button"
                onClick={() => {
                  if (notice.read_at === null) markRead(notice.id);
                  router.push(notificationPath(notice.category, notice.type));
                }}
                className={`flex min-h-16 w-full items-start gap-3 px-4 py-3.5 text-start active:bg-canvas ${notice.read_at === null ? "bg-mkt-mint-bg" : ""}`}
              >
                <span className={`mt-2 size-2 shrink-0 rounded-full ${notice.read_at === null ? "bg-primary" : "bg-transparent"}`} aria-hidden="true" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={notice.read_at === null ? "font-bold text-ink" : "font-medium text-ink-soft"}>
                    {notice.title}
                    {notice.read_at === null && <span className="sr-only"> ({t("unread")})</span>}
                  </span>
                  <span className="text-sm text-ink-soft">{notice.body}</span>
                  <span className="text-xs text-ink-muted">{formatShortDate(notice.updated_at, locale)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
