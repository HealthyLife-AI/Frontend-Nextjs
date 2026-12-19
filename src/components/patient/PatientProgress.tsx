"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { getAdherence, getProgress, logWeight, type PatientProgress as Progress } from "@/lib/patient/api";
import { formatNumber } from "@/lib/patient/names";
import { isoDate } from "@/lib/patient/today";
import { parseWeight, weightSummary } from "@/lib/patient/weight";
import { usePatientAuth } from "./PatientAuthProvider";

/** Log today's weight; see the latest weight, the change since the first reading and the recent readings. */
export function PatientProgress() {
  const t = useTranslations("patient.progress");
  const locale = useLocale();
  const { patientFetch } = usePatientAuth();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [adherence, setAdherence] = useState<number | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [weight, setWeight] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const today = new Date();
    const from = new Date(today);
    from.setDate(from.getDate() - 89);
    try {
      const [result, week] = await Promise.all([getProgress(patientFetch, isoDate(from), isoDate(today)), getAdherence(patientFetch)]);
      setLoadFailed(!result.ok);
      if (result.ok) setProgress(result.data);
      setAdherence(week.ok ? week.data.adherence_percent : null);
    } catch {
      setLoadFailed(true);
    }
  }, [patientFetch]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading on mount
    load();
  }, [load]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const value = parseWeight(weight);
    if (value === null) {
      setMessage({ ok: false, text: t("invalid") });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const result = await logWeight(patientFetch, value, isoDate(new Date()));
      setMessage(result.ok ? { ok: true, text: t("saved") } : { ok: false, text: t("failed") });
      if (result.ok) {
        setWeight("");
        load();
      }
    } catch {
      setMessage({ ok: false, text: navigator.onLine ? t("failed") : t("offline") });
    }
    setSaving(false);
  }

  const summary = progress ? weightSummary(progress.weight_trend) : null;
  const recent = (progress?.weight_trend ?? []).filter((r) => r.weight_kg !== null).slice(-6).reverse();
  const kg = (value: number) => t("kg", { value: formatNumber(value, locale) });

  return (
    <main className="mt-3 flex flex-col gap-4">
      <form onSubmit={submit} noValidate className="flex flex-col gap-3 rounded-panel bg-card p-4 shadow-panel">
        <h1 className="text-lg font-bold text-ink">{t("title")}</h1>
        <TextField label={t("weight")} inputMode="decimal" dir="ltr" value={weight} onChange={(e) => setWeight(e.target.value)} />
        {message && (
          <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-status-on-track-ink" : "text-status-late-ink"}`}>
            {message.text}
          </p>
        )}
        <Button type="submit" isLoading={saving} disabled={!weight.trim()} className="h-12 w-full">
          {t("save")}
        </Button>
      </form>

      {loadFailed && <p className="text-center text-sm text-ink-muted">{t("loadFailed")}</p>}

      {summary && (
        <section className="flex flex-col gap-2 rounded-panel bg-card p-4 shadow-panel">
          <p className="text-sm text-ink-muted">{t("latest")}</p>
          <p className="text-3xl font-bold text-ink">{kg(summary.latest)}</p>
          {summary.change !== null && summary.change !== 0 && (
            <p className="text-sm text-ink-soft">
              {summary.change < 0 ? t("down", { value: kg(-summary.change) }) : t("up", { value: kg(summary.change) })}
            </p>
          )}
          <ul className="mt-2 divide-y divide-divider text-sm">
            {recent.map((r) => (
              <li key={r.recorded_at} className="flex justify-between py-2">
                <span className="text-ink-soft">{new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB", { day: "numeric", month: "short" }).format(new Date(`${r.recorded_at}T12:00:00`))}</span>
                <span className="font-semibold text-ink">{kg(r.weight_kg as number)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {adherence !== null && (
        <p className="rounded-panel bg-card p-4 text-sm text-ink-soft shadow-panel">
          {t("adherence", { value: formatNumber(Math.round(adherence), locale) })}
        </p>
      )}
      {progress && !summary && <p className="text-center text-sm text-ink-muted">{t("empty")}</p>}
    </main>
  );
}
