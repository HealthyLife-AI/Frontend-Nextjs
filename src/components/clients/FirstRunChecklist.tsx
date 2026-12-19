"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ChecklistState, StepId } from "@/lib/firstRun/checklist";

type Props = {
  state: ChecklistState;
  /** The first patient, once there is one: where steps 2 and 3 lead. */
  firstPatientId: number | null;
  onAddPatient: () => void;
};

const BUTTON = "inline-flex h-10 shrink-0 items-center rounded-field bg-gradient-to-br from-primary to-mkt-teal-deep px-4 text-sm font-bold text-white shadow-brand";

/**
 * Three steps for a nutritionist who has just signed up: add the first
 * patient, design their plan, send them the sign-in details. Hidden by the
 * caller when done (lib/firstRun/checklist). Each open step names its action;
 * only the next one is a button.
 */
export function FirstRunChecklist({ state, firstPatientId, onAddPatient }: Props) {
  const t = useTranslations("firstRun");
  const patientPath = firstPatientId === null ? "/dashboard/patients" : `/dashboard/patients/${firstPatientId}`;

  const action = (id: StepId) => {
    if (id === "addPatient") {
      return (
        <button type="button" onClick={onAddPatient} className={BUTTON}>
          {t("addPatient.action")}
        </button>
      );
    }

    return (
      <Link href={id === "designPlan" ? `${patientPath}/plan` : patientPath} className={BUTTON}>
        {t(`${id}.action`)}
      </Link>
    );
  };

  return (
    <section aria-labelledby="first-run-title" className="flex flex-col gap-4 rounded-panel border border-border/70 bg-card p-5 shadow-panel">
      <div className="flex items-center justify-between gap-3">
        <h2 id="first-run-title" className="text-base font-bold text-ink">
          {t("title")}
        </h2>
        <span className="rounded-full bg-mkt-mint-bg px-3 py-1 text-xs font-bold text-mkt-teal-deep">
          {t("progress", { done: state.doneCount, total: state.steps.length })}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-divider" aria-hidden="true">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(state.doneCount / state.steps.length) * 100}%` }} />
      </div>

      <ol className="flex flex-col gap-3">
        {state.steps.map((step, index) => {
          const isNext = step.id === state.nextStep;
          return (
            <li key={step.id} className={`flex items-center gap-3 rounded-field p-3 ${isNext ? "bg-mkt-mint-bg/60" : ""}`}>
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  step.done ? "bg-accent text-white" : "border border-border bg-canvas text-ink-muted"
                }`}
                aria-hidden="true"
              >
                {step.done ? <Check size={16} strokeWidth={2.5} /> : index + 1}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={`text-sm font-bold ${step.done ? "text-ink-muted line-through" : "text-ink"}`}>{t(`${step.id}.title`)}</span>
                {!step.done && <span className="text-xs text-ink-soft">{t(`${step.id}.hint`)}</span>}
                {step.done && <span className="sr-only">{t("done")}</span>}
              </span>
              {isNext && action(step.id)}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
