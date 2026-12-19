"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { acceptConsent } from "@/lib/patient/api";
import type { ConsentState } from "@/lib/patient/types";
import { usePatientAuth } from "./PatientAuthProvider";

/** BR-17: before anything else, the patient accepts the current privacy policy (same gate as the app). */
export function ConsentCard({ consent, onAccepted }: { consent: ConsentState; onAccepted: () => void }) {
  const t = useTranslations("patient.consent");
  const { patientFetch } = usePatientAuth();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function accept() {
    setBusy(true);
    setFailed(false);
    const result = await acceptConsent(patientFetch, consent.current_version);
    setBusy(false);
    if (result.ok) onAccepted();
    else setFailed(true);
  }

  return (
    <section className="flex flex-col gap-4 rounded-panel bg-card p-5 shadow-panel">
      <h1 className="text-xl font-bold text-ink">{t("title")}</h1>
      <p className="text-sm leading-relaxed text-ink-soft">{t("body")}</p>
      <Link href="/privacy" target="_blank" className="text-sm font-semibold text-mkt-teal-deep underline">
        {t("read")}
      </Link>
      {failed && (
        <p role="alert" className="text-sm text-status-late-ink">
          {t("failed")}
        </p>
      )}
      <Button type="button" onClick={accept} isLoading={busy} className="h-12 w-full">
        {t("accept")}
      </Button>
    </section>
  );
}
