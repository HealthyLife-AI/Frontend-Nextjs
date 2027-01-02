"use client";

import { FormEvent, useState } from "react";
import { ClipboardCheck, Lightbulb, MoonStar, Scale } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { getAdherence, getCheckin, getMeasurements, getWeightInsight, logWeight, type PatientAdherence } from "@/lib/patient/api";
import { formatNumber } from "@/lib/patient/names";
import { parseWeight, weightSummary } from "@/lib/patient/weight";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, PatientEmpty, PatientError, PatientRow, PatientSkeleton, PatientTitle } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";
import { useSaver } from "./useSaver";
import { useToday } from "./useToday";
import { WeightChart } from "./WeightChart";

/** Weight (entry, change and chart), the week's adherence, and the way to sleep, mood and the check-in. */
export function PatientProgress() {
  const t = useTranslations("patient.progress");
  const tPatient = useTranslations("patient");
  const locale = useLocale();
  const today = useToday();
  const measurements = usePatientQuery("measurements", getMeasurements);
  const adherence = usePatientQuery("adherence", getAdherence);
  const insight = usePatientQuery("insight", getWeightInsight);
  const checkin = usePatientQuery("checkin", getCheckin);

  if (measurements.data === undefined) {
    return measurements.error ? <PatientError error={measurements.error} onRetry={measurements.reload} /> : <PatientSkeleton hero />;
  }

  const readings = measurements.data.flatMap((r) => (r.weight_kg === null ? [] : [{ recorded_at: r.recorded_at, weight_kg: r.weight_kg }]));
  const summary = weightSummary(readings);
  const kg = (value: number) => t("kg", { value: formatNumber(value, locale) });

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={tPatient("nav.progress")} />

      <section className={`${CARD} flex flex-col gap-4 p-5`}>
        {summary ? (
          <>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm text-ink-muted">{t("latest")}</p>
                <p className="whitespace-nowrap text-3xl font-bold text-ink">{kg(summary.latest)}</p>
              </div>
              {summary.change !== null && summary.change !== 0 && (
                <p className="pb-1 text-end text-sm text-ink-soft">{summary.change < 0 ? t("down", { value: kg(-summary.change) }) : t("up", { value: kg(summary.change) })}</p>
              )}
            </div>
            {readings.length > 1 && <WeightChart readings={readings} />}
          </>
        ) : (
          <PatientEmpty icon={Scale} title={t("emptyTitle")} body={t("empty")} />
        )}
        <WeightForm today={today} current={readings.find((r) => r.recorded_at === today)?.weight_kg ?? null} onSaved={() => Promise.all([measurements.reload(), insight.reload()])} />
      </section>

      {insight.data && (
        <section className="flex gap-3 rounded-panel bg-mkt-mint-bg p-4">
          <Lightbulb size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-mkt-teal-deep" aria-hidden="true" />
          <p dir="auto" className="text-sm leading-relaxed text-ink">{insight.data.text ?? insight.data.text_ar}</p>
        </section>
      )}

      {adherence.data && <WeekCard week={adherence.data} />}

      <div className={`${CARD} divide-y divide-divider`}>
        {checkin.data && <PatientRow href="/patient/checkin" icon={ClipboardCheck} title={tPatient("checkin.title")} subtitle={tPatient("checkin.waiting")} />}
        <PatientRow href="/patient/wellbeing" icon={MoonStar} title={tPatient("wellbeing.title")} subtitle={tPatient("wellbeing.subtitle")} />
      </div>
    </main>
  );
}

function WeightForm({ today, current, onSaved }: { today: string; current: number | null; onSaved: () => void }) {
  const t = useTranslations("patient.progress");
  const { patientFetch } = usePatientAuth();
  const { save, saving } = useSaver();
  const [weight, setWeight] = useState("");
  const [invalid, setInvalid] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const value = parseWeight(weight);
    setInvalid(value === null);
    if (value === null) return;
    if (await save(() => logWeight(patientFetch, value, today), t("saved"))) {
      setWeight("");
      onSaved();
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-2 border-t border-divider pt-4">
      <label htmlFor="patient-weight" className="text-sm font-semibold text-ink">
        {current === null ? t("title") : t("editToday")}
      </label>
      <div className="flex gap-2">
        <input
          id="patient-weight"
          inputMode="decimal"
          autoComplete="off"
          dir="ltr"
          placeholder={current === null ? t("weight") : String(current)}
          value={weight}
          onChange={(e) => {
            setWeight(e.target.value);
            setInvalid(false);
          }}
          aria-invalid={invalid}
          aria-describedby={invalid ? "patient-weight-error" : undefined}
          className="h-12 min-w-0 flex-1 rounded-field border border-border bg-canvas/60 px-3.5 text-center text-base text-ink outline-none placeholder:text-ink-muted focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
        />
        <Button type="submit" isLoading={saving} disabled={!weight.trim()} className="h-12 px-7">
          {t("save")}
        </Button>
      </div>
      {invalid && (
        <p id="patient-weight-error" role="alert" className="text-sm text-status-late-ink">
          {t("invalid")}
        </p>
      )}
    </form>
  );
}

/** The last seven days. With too few logged days there is no percentage to show, only how many days are missing. */
function WeekCard({ week }: { week: PatientAdherence }) {
  const t = useTranslations("patient.progress");
  const locale = useLocale();
  const { adherence_percent: percent, logged_days: logged, window_days: days, required_days: required } = week;
  if (percent === null && logged === undefined) return null;

  return (
    <section className={`${CARD} flex flex-col gap-3 p-5`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-bold text-ink">{t("week")}</h2>
        {percent !== null && <p className="text-2xl font-bold text-mkt-teal-deep">{t("percent", { value: formatNumber(Math.round(percent), locale) })}</p>}
      </div>
      {percent !== null && (
        <div className="h-2.5 overflow-hidden rounded-full bg-divider" aria-hidden="true">
          <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, percent)}%` }} />
        </div>
      )}
      <p className="text-sm text-ink-soft">
        {percent !== null && t("weekMeaning")}{" "}
        {logged !== undefined && days !== undefined && t("daysLogged", { logged, days })}{" "}
        {percent === null && required !== undefined && t("needDays", { required })}
      </p>
    </section>
  );
}
