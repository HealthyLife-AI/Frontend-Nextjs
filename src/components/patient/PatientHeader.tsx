"use client";

import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { usePatientAuth } from "./PatientAuthProvider";

/** The patient's name and sign-out, at the top of every patient page. */
export function PatientHeader() {
  const t = useTranslations("patient");
  const { user, logout } = usePatientAuth();
  const router = useRouter();
  const firstName = user?.name.trim().split(/\s+/)[0] ?? "";

  return (
    <header className="flex items-center justify-between gap-3 py-2">
      <p className="text-lg font-bold text-ink">{t("hello", { name: firstName })}</p>
      <button
        type="button"
        onClick={async () => {
          await logout();
          router.replace("/patient/login");
        }}
        className="flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-semibold text-ink-muted hover:bg-card"
      >
        <LogOut size={18} strokeWidth={1.75} className="rtl:-scale-x-100" />
        {t("signOut")}
      </button>
    </header>
  );
}
