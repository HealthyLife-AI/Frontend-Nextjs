"use client";

import { useState, type ReactNode } from "react";
import { Frown, Meh, Minus, Plus, Smile, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { getWellbeing, saveWellbeing, type Wellbeing as Entry } from "@/lib/patient/api";
import { formatNumber, formatWeekday } from "@/lib/patient/names";
import { daysFrom, isoDate } from "@/lib/patient/today";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, Chip, PatientError, PatientSkeleton, PatientTitle } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";
import { useSaver } from "./useSaver";
import { useToday } from "./useToday";

const FACES: Record<"good" | "ok" | "low" | "poor", LucideIcon> = { good: Smile, ok: Meh, low: Frown, poor: Frown };

/** Sleep, stress and mood for one of the last seven days: taps only, a note if wanted. */
export function Wellbeing() {
  const t = useTranslations("patient.wellbeing");
  const locale = useLocale();
  const today = useToday();
  const noon = new Date(`${today}T12:00:00`);
  const days = daysFrom(new Date(noon.getFullYear(), noon.getMonth(), noon.getDate() - 6), 7);
  const [day, setDay] = useState(today);
  const week = usePatientQuery(`wellbeing:${today}`, (fetcher) => getWellbeing(fetcher, isoDate(days[0]), today));

  if (week.data === undefined) return week.error ? <PatientError error={week.error} onRetry={week.reload} /> : <PatientSkeleton rows={4} />;
  const entries = new Map(week.data.map((entry) => [entry.date, entry]));

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("title")} back="/patient/progress" />
      <div role="group" aria-label={t("pickDay")} className="grid grid-cols-7 gap-1.5">
        {days.map((date) => {
          const iso = isoDate(date);
          const active = iso === day;
          const hours = entries.get(iso)?.sleep_hours;
          return (
            <button
              key={iso}
              type="button"
              aria-pressed={active}
              onClick={() => setDay(iso)}
              className={`flex min-h-18 flex-col items-center justify-center gap-1 rounded-field text-xs ${active ? "bg-gradient-to-br from-primary to-mkt-teal-deep font-semibold text-white shadow-brand" : "bg-card text-ink-muted"}`}
            >
              {iso === today ? t("today") : formatWeekday(date, locale)}
              <span className={`text-sm font-bold ${active ? "text-white" : "text-ink"}`}>{hours == null ? "–" : t("hoursShort", { value: formatNumber(hours, locale) })}</span>
            </button>
          );
        })}
      </div>
      <DayForm key={day} day={day} entry={entries.get(day)} onSaved={week.reload} />
    </main>
  );
}

function DayForm({ day, entry, onSaved }: { day: string; entry?: Entry; onSaved: () => void }) {
  const t = useTranslations("patient.wellbeing");
  const locale = useLocale();
  const { patientFetch } = usePatientAuth();
  const { save, saving } = useSaver();
  const [form, setForm] = useState<Entry>(entry ?? { date: day, sleep_hours: null, sleep_quality: null, stress: null, mood: null, note: null });
  const set = (change: Partial<Entry>) => setForm((current) => ({ ...current, ...change }));
  const hours = form.sleep_hours;
  const empty = hours === null && !form.sleep_quality && !form.stress && !form.mood && !form.note?.trim();
  const step = (by: number) => set({ sleep_hours: hours === null ? 7 : Math.min(16, Math.max(0, hours + by)) });

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (await save(() => saveWellbeing(patientFetch, { ...form, note: form.note?.trim() || null }), t("saved"))) onSaved();
      }}
      className="flex flex-col gap-4"
    >
      <section className={`${CARD} flex flex-col gap-4 p-5`}>
        <h2 className="font-bold text-ink">{t("hours")}</h2>
        <div className="flex items-center justify-between">
          <Step label={t("less")} onClick={() => step(-0.5)}>
            <Minus size={22} strokeWidth={2} aria-hidden="true" />
          </Step>
          <button type="button" onClick={() => hours === null && step(0)} aria-live="polite" className="min-h-12 px-4 text-3xl font-bold text-ink">
            {hours === null ? <span className="text-base font-semibold text-ink-muted">{t("tapToSet")}</span> : t("hoursLong", { count: hours, value: formatNumber(hours, locale) })}
          </button>
          <Step label={t("more")} onClick={() => step(0.5)}>
            <Plus size={22} strokeWidth={2} aria-hidden="true" />
          </Step>
        </div>
        <Choice label={t("quality.label")} options={["good", "ok", "poor"]} value={form.sleep_quality} name={(v) => t(`quality.${v}`)} onChange={(sleep_quality) => set({ sleep_quality })} faces />
      </section>
      <section className={`${CARD} flex flex-col gap-5 p-5`}>
        <Choice label={t("mood.label")} options={["good", "ok", "low"]} value={form.mood} name={(v) => t(`mood.${v}`)} onChange={(mood) => set({ mood })} faces />
        <Choice label={t("stress.label")} options={["low", "medium", "high"]} value={form.stress} name={(v) => t(`stress.${v}`)} onChange={(stress) => set({ stress })} />
        <label className="flex flex-col gap-2 text-sm font-bold text-ink">
          {t("note")}
          <textarea
            rows={2}
            maxLength={280}
            value={form.note ?? ""}
            onChange={(e) => set({ note: e.target.value })}
            className="rounded-field border border-border bg-canvas/60 p-3 text-base font-normal text-ink outline-none focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
          />
        </label>
      </section>
      <Button type="submit" isLoading={saving} disabled={empty} className="h-13 w-full text-base">
        {t("save")}
      </Button>
    </form>
  );
}

function Step({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex size-14 items-center justify-center rounded-full bg-mkt-mint-bg text-mkt-teal-deep active:scale-95">
      {children}
    </button>
  );
}

function Choice<T extends string>({ label, options, value, name, onChange, faces = false }: { label: string; options: T[]; value: T | null; name: (value: T) => string; onChange: (value: T | null) => void; faces?: boolean }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <p className="text-sm font-bold text-ink">{label}</p>
      <div className="grid grid-cols-3 gap-2">
        {options.map((option) => {
          const Face = faces ? FACES[option as keyof typeof FACES] : null;
          return (
            <Chip key={option} active={option === value} onClick={() => onChange(option === value ? null : option)}>
              {Face && <Face size={18} strokeWidth={1.75} aria-hidden="true" />}
              {name(option)}
            </Chip>
          );
        })}
      </div>
    </div>
  );
}
