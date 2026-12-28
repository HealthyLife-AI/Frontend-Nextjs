"use client";

import { useTranslations } from "next-intl";
import { ActivityList } from "@/components/admin/ActivityList";
import { PatientTable } from "@/components/admin/PatientRows";
import { PageHeader } from "@/components/ui/PageHeader";
import { listAdminPatients } from "@/lib/admin/api";

/** Which patients still use the app and which stopped: a file number, the nutritionist and a time. */
export default function AdminPatientsPage() {
  const t = useTranslations("admin");

  return (
    <div className="flex flex-col gap-7">
      <PageHeader eyebrow={t("eyebrow")} title={t("patientsTitle")} subtitle={t("patientsSubtitle")} />
      <ActivityList of="patients" load={listAdminPatients}>
        {(page) => <PatientTable patients={page.data} />}
      </ActivityList>
    </div>
  );
}
