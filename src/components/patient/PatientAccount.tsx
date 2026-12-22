"use client";

import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { useRouter } from "@/i18n/navigation";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, PatientTitle } from "./PatientUi";

/** The patient's account: language and sign-out. */
export function PatientAccount() {
  const t = useTranslations("patient");
  const { user, logout } = usePatientAuth();
  const router = useRouter();

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("nav.account")} subtitle={user?.name} />
      <section className={`${CARD} flex items-center justify-between gap-3 p-4`}>
        <h2 className="font-semibold text-ink">{t("account.language")}</h2>
        <LocaleSwitcher />
      </section>
      <button
        type="button"
        onClick={async () => {
          await logout();
          router.replace("/patient/login");
        }}
        className={`${CARD} flex min-h-14 items-center justify-center gap-2 text-sm font-semibold text-status-late-ink active:bg-canvas`}
      >
        <LogOut size={18} strokeWidth={1.75} className="rtl:-scale-x-100" aria-hidden="true" />
        {t("signOut")}
      </button>
    </main>
  );
}
