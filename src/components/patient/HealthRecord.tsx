"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import { Link } from "@/i18n/navigation";
import { getHealthRecords } from "@/lib/patient/api";
import { formatNumber } from "@/lib/patient/names";
import { CARD, PatientError, PatientSkeleton, PatientTitle } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";

/** Goal, medications and allergies as the nutritionist recorded them: to read and check, with a way to report a mistake. */
export function HealthRecord() {
  const t = useTranslations("patient.health");
  const tRecord = useTranslations("healthRecords");
  const locale = useLocale();
  const records = usePatientQuery("health", getHealthRecords);

  if (records.data === undefined) return records.error ? <PatientError error={records.error} onRetry={records.reload} /> : <PatientSkeleton rows={3} />;

  const { goal, medications, allergies } = records.data;
  /** A label the server may add before this page knows it falls back to the raw text. */
  const label = (key: string, fallback: string) => (tRecord.has(key) ? tRecord(key) : fallback);

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("title")} back="/patient/account" />
      <Section title={t("goal")}>
        {goal ? (
          <p className="text-ink">
            {label(`goal.${goal.goal_type}`, goal.goal_type)}
            {goal.target_weight_kg !== null && ` · ${t("target", { value: formatNumber(goal.target_weight_kg, locale) })}`}
          </p>
        ) : (
          <Nothing />
        )}
      </Section>
      <Section title={t("allergies")}>
        {allergies.length === 0 && <Nothing />}
        {allergies.map((allergy) => (
          <div key={allergy.id} className="flex items-center justify-between gap-3">
            <p className="text-ink">{allergy.other_text || label(`group.${allergy.group}`, allergy.label)}</p>
            <Badge tone={allergy.class === "confirmed_allergy" ? "danger" : "warning"}>{label(`class.${allergy.class}`, allergy.class)}</Badge>
          </div>
        ))}
      </Section>
      <Section title={t("medications")}>
        {medications.length === 0 && <Nothing />}
        {medications.map((medication) => (
          <div key={medication.id}>
            <p className="font-medium text-ink">
              {medication.name} {medication.dose}
            </p>
            <p className="text-sm text-ink-muted">
              {[medication.frequency, medication.timing && medication.timing !== "any" ? label(`timing.${medication.timing}`, medication.timing) : null].filter(Boolean).join(" · ")}
            </p>
          </div>
        ))}
      </Section>
      <p className="px-2 text-center text-sm leading-relaxed text-ink-soft">
        {t("wrong")}{" "}
        <Link href="/patient/care/requests?reason=other" className="font-semibold text-mkt-teal-deep underline">
          {t("tell")}
        </Link>
      </p>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${CARD} flex flex-col gap-3 p-5`}>
      <h2 className="text-sm font-bold text-ink-soft">{title}</h2>
      {children}
    </section>
  );
}

function Nothing() {
  return <p className="text-sm text-ink-muted">{useTranslations("patient.health")("nothing")}</p>;
}
