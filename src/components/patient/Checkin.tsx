"use client";

import { useState } from "react";
import { Check, ClipboardCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { useRouter } from "@/i18n/navigation";
import { getCheckin, sendCheckin } from "@/lib/patient/api";
import { patientCache } from "@/lib/patient/cache";
import { toggleOption, type CheckinAnswers, type CheckinQuestion, type PendingCheckin } from "@/lib/patient/checkin";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, PatientEmpty, PatientError, PatientSkeleton, PatientTitle } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";
import { useSaver } from "./useSaver";

/** The nutritionist's short check-in, one question at a time; a single choice moves on by itself. */
export function Checkin() {
  const t = useTranslations("patient.checkin");
  const checkin = usePatientQuery("checkin", getCheckin);

  if (checkin.data === undefined) return checkin.error ? <PatientError error={checkin.error} onRetry={checkin.reload} /> : <PatientSkeleton rows={4} />;

  return (
    <main className="flex flex-1 flex-col gap-4">
      <PatientTitle title={t("title")} back="/patient" />
      {checkin.data ? <Questions checkin={checkin.data} /> : <PatientEmpty icon={ClipboardCheck} title={t("none")} body={t("noneBody")} />}
    </main>
  );
}

function Questions({ checkin }: { checkin: PendingCheckin }) {
  const t = useTranslations("patient.checkin");
  const router = useRouter();
  const { patientFetch } = usePatientAuth();
  const { save, saving } = useSaver();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<CheckinAnswers>({});
  const total = checkin.questions.length;
  const question = checkin.questions[index];
  const last = index === total - 1;
  const answered = (answers[question.key]?.length ?? 0) > 0;

  async function submit(all: CheckinAnswers) {
    const sent = await save(() => sendCheckin(patientFetch, checkin.id, all), t("thanks"), (error) =>
      error.code === "checkin_expired" ? t("expired") : error.code === "checkin_already_submitted" ? t("already") : null
    );
    if (!sent) return;
    patientCache.set<PendingCheckin | null>("checkin", () => null);
    router.push("/patient");
  }

  function answer(value: string | string[], next: boolean) {
    setAnswers({ ...answers, [question.key]: value });
    if (next && !last) setTimeout(() => setIndex((i) => (i === index ? i + 1 : i)), 220);
  }

  return (
    <>
      <div className="flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={index + 1} aria-label={t("progress", { current: index + 1, total })}>
        {checkin.questions.map((q, i) => (
          <span key={q.key} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= index ? "bg-primary" : "bg-border"}`} />
        ))}
      </div>
      <section key={question.key} className={`${CARD} animate-page-in flex flex-col gap-4 p-5`}>
        <div>
          <h2 className="text-lg font-bold text-ink">{question.label}</h2>
          {question.type === "multi" && question.max !== null && <p className="mt-1 text-sm text-ink-muted">{t("upTo", { max: question.max })}</p>}
          {!question.required && <p className="mt-1 text-sm text-ink-muted">{t("optional")}</p>}
        </div>
        <Answer question={question} value={answers[question.key]} onAnswer={answer} />
      </section>
      <div className="flex gap-2">
        {index > 0 && (
          <Button type="button" variant="secondary" onClick={() => setIndex(index - 1)} disabled={saving} className="h-13">
            {t("previous")}
          </Button>
        )}
        <Button type="button" onClick={() => (last ? submit(answers) : setIndex(index + 1))} disabled={question.required && !answered} isLoading={saving} className="h-13 flex-1 text-base">
          {last ? t("submit") : t("next")}
        </Button>
      </div>
    </>
  );
}

function Answer({ question, value, onAnswer }: { question: CheckinQuestion; value: string | string[] | undefined; onAnswer: (value: string | string[], next: boolean) => void }) {
  if (question.type === "text") {
    return (
      <textarea
        rows={4}
        maxLength={question.max ?? undefined}
        aria-label={question.label}
        value={(value as string | undefined) ?? ""}
        onChange={(e) => onAnswer(e.target.value, false)}
        className="rounded-field border border-border bg-canvas/60 p-3 text-base text-ink outline-none focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
      />
    );
  }

  const chosen = Array.isArray(value) ? value : value ? [value] : [];

  return (
    <div className="flex flex-col gap-2">
      {question.options.map((option) => {
        const active = chosen.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => (question.type === "single" ? onAnswer(option.value, true) : onAnswer(toggleOption(chosen, option.value, question.max), false))}
            className={`flex min-h-13 items-center justify-between rounded-field border px-4 text-start text-[15px] transition-colors ${active ? "border-primary bg-primary/10 font-semibold text-mkt-teal-deep" : "border-border text-ink active:bg-canvas"}`}
          >
            {option.label}
            {active && <Check size={20} strokeWidth={2.25} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
