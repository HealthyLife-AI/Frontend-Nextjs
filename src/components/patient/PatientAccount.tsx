"use client";

import { Bell, HeartPulse, KeyRound, LogOut, ShieldCheck, ThumbsUp, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { Link, useRouter } from "@/i18n/navigation";
import { getUnreadCount } from "@/lib/patient/api";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, CountBadge, PatientRow, PatientTitle } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";

/** The patient's account: notifications, health record, food likes, password, language, and leaving. */
export function PatientAccount() {
  const t = useTranslations("patient");
  const { user, logout } = usePatientAuth();
  const router = useRouter();
  const unread = usePatientQuery("unread", getUnreadCount);

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("nav.account")} />

      <section className={`${CARD} flex items-center gap-3 p-5`}>
        <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-mkt-teal-deep text-xl font-bold text-white">
          {user?.name.trim().charAt(0)}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold text-ink">{user?.name}</h2>
          <p className="text-sm text-ink-muted">
            <bdi>{user?.username}</bdi>
            {user?.patient_code && (
              <>
                {" · "}
                <bdi>{user.patient_code}</bdi>
              </>
            )}
          </p>
        </div>
      </section>

      {user?.password_is_temporary && (
        <Link href="/patient/account/password" className="flex items-center gap-3 rounded-panel bg-status-attention-bg p-4 text-sm text-status-attention-ink">
          <KeyRound size={20} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
          <span>{t("account.temporary")}</span>
        </Link>
      )}

      <div className={`${CARD} divide-y divide-divider`}>
        <PatientRow
          href="/patient/account/notifications"
          icon={Bell}
          title={t("notifications.title")}
          badge={<CountBadge count={unread.data?.unread ?? 0} label={t("notifications.unread")} />}
        />
        <PatientRow href="/patient/account/health" icon={HeartPulse} title={t("health.title")} subtitle={t("health.subtitle")} />
        <PatientRow href="/patient/account/food" icon={ThumbsUp} title={t("food.title")} subtitle={t("food.subtitle")} />
      </div>

      <div className={`${CARD} divide-y divide-divider`}>
        <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-3">
          <h2 className="font-semibold text-ink">{t("account.language")}</h2>
          <LocaleSwitcher />
        </div>
        <PatientRow href="/patient/account/password" icon={KeyRound} title={t("password.title")} />
        <PatientRow href="/privacy" icon={ShieldCheck} title={t("account.privacy")} />
      </div>

      <button
        type="button"
        onClick={async () => {
          await logout();
          router.replace("/patient/login");
        }}
        className={`${CARD} flex min-h-14 items-center justify-center gap-2 font-semibold text-ink active:bg-canvas`}
      >
        <LogOut size={18} strokeWidth={1.75} className="rtl:-scale-x-100" aria-hidden="true" />
        {t("signOut")}
      </button>
      <Link href="/patient/account/delete" className="flex min-h-11 items-center justify-center gap-2 text-sm font-medium text-status-late-ink">
        <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
        {t("delete.title")}
      </Link>
    </main>
  );
}
