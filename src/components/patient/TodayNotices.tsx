"use client";

import { ClipboardCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { getCheckin } from "@/lib/patient/api";
import { CARD, PatientRow } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";

/** What is waiting for the patient today; nothing at all when nothing is. */
export function TodayNotices() {
  const t = useTranslations("patient");
  const checkin = usePatientQuery("checkin", getCheckin);

  if (!checkin.data) return null;

  return (
    <div className={`${CARD} divide-y divide-divider`}>
      <PatientRow href="/patient/checkin" icon={ClipboardCheck} title={t("checkin.title")} subtitle={t("checkin.waiting")} />
    </div>
  );
}
