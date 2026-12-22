"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useRouter } from "@/i18n/navigation";
import { deleteAccount } from "@/lib/patient/api";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, PatientTitle } from "./PatientUi";
import { useSaver } from "./useSaver";

/** Permanent deletion: what goes, then the password and an explicit tick. */
export function DeleteAccount() {
  const t = useTranslations("patient.delete");
  const { patientFetch, logout } = usePatientAuth();
  const { save, saving } = useSaver();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [sure, setSure] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const deleted = await save(
      () => deleteAccount(patientFetch, password),
      t("done"),
      (error) => (error.errors?.password ? t("wrongPassword") : null)
    );
    if (!deleted) return;
    await logout();
    router.replace("/patient/login");
  }

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("title")} back="/patient/account" />
      <form onSubmit={submit} noValidate className={`${CARD} flex flex-col gap-5 p-5`}>
        <div className="rounded-field bg-status-late-bg p-4 text-sm leading-relaxed text-status-late-ink">
          <p className="font-bold">{t("warning")}</p>
          <p className="mt-1">{t("body")}</p>
        </div>
        <TextField label={t("password")} type="password" autoComplete="current-password" dir="ltr" className="text-base" value={password} onChange={(e) => setPassword(e.target.value)} />
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="size-5 shrink-0 accent-danger" />
          {t("sure")}
        </label>
        <Button type="submit" variant="secondary" isLoading={saving} disabled={!sure || !password} className="h-13 w-full border-danger/50 text-base text-status-late-ink hover:border-danger hover:bg-status-late-bg">
          {t("confirm")}
        </Button>
      </form>
    </main>
  );
}
