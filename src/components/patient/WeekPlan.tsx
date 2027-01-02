"use client";

import { useState } from "react";
import { ClipboardList, Quote, ShoppingBasket } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { joinList } from "@/lib/format/text";
import { foodName, formatNumber, formatWeekday } from "@/lib/patient/names";
import { daysFrom, isoDate, mealsForDay } from "@/lib/patient/today";
import { MealIcon } from "./MealIcon";
import { CARD, PatientEmpty, PatientError, PatientRow, PatientSkeleton, PatientTitle } from "./PatientUi";
import { usePlan } from "./useMealLogging";

/** The coming seven days of the plan, today first, with the nutritionist's instructions and the shopping list. */
export function WeekPlan() {
  const t = useTranslations("patient");
  const locale = useLocale();
  const plan = usePlan();
  const [selected, setSelected] = useState(0);

  if (plan.data === undefined) return plan.error ? <PatientError error={plan.error} onRetry={plan.reload} /> : <PatientSkeleton rows={4} />;
  if (!plan.data) {
    return (
      <main>
        <PatientTitle title={t("plan.title")} />
        <PatientEmpty icon={ClipboardList} title={t("today.noPlanTitle")} body={t("today.noPlan")} />
      </main>
    );
  }

  const days = daysFrom(new Date(), 7);
  const meals = mealsForDay(plan.data, days[selected]);

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("plan.title")} />

      <div role="group" aria-label={t("plan.pickDay")} className="-mx-4 grid auto-cols-[minmax(2.75rem,1fr)] grid-flow-col gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
        {days.map((day, i) => (
          <button
            key={isoDate(day)}
            type="button"
            aria-pressed={i === selected}
            onClick={() => setSelected(i)}
            className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-field text-xs font-medium transition-colors ${
              i === selected ? "bg-gradient-to-br from-primary to-mkt-teal-deep text-white shadow-brand" : "bg-card text-ink-muted active:bg-mkt-mint-bg"
            }`}
          >
            <span>{i === 0 ? t("plan.today") : formatWeekday(day, locale)}</span>
            <span className={`text-base font-bold ${i === selected ? "text-white" : "text-ink"}`}>{day.getDate()}</span>
          </button>
        ))}
      </div>

      {plan.data.patient_instructions && (
        <section className="flex gap-3 rounded-panel bg-mkt-mint-bg p-4">
          <Quote size={18} strokeWidth={1.75} className="mt-1 shrink-0 text-mkt-teal-deep" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-bold text-mkt-teal-deep">{t("plan.instructions")}</h2>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink">{plan.data.patient_instructions}</p>
          </div>
        </section>
      )}

      {meals.length === 0 && <PatientEmpty icon={ClipboardList} title={t("plan.emptyDay")} />}
      {meals.map((meal) => (
        <Link key={meal.id} href={`/patient/meals/${meal.id}`} className={`${CARD} flex flex-col gap-3 p-4 active:bg-canvas`}>
          <span className="flex items-center gap-2.5 text-mkt-teal-deep">
            <MealIcon name={meal.name} />
            <span className="flex-1 font-bold text-ink">{t(`meals.${meal.name}`)}</span>
            <span className="text-sm text-ink-muted">{t("today.kcal", { value: formatNumber(Math.round(meal.macros.calories), locale) })}</span>
          </span>
          <span className="flex flex-col gap-1.5 text-sm">
            {meal.items.map((item) => (
              <span key={item.id} className="flex flex-col">
                <span className="flex justify-between gap-3">
                  <span className="text-ink">{foodName(item.food, locale)}</span>
                  <span className="shrink-0 text-ink-muted">{t("grams", { value: formatNumber(Math.round(item.quantity_grams), locale) })}</span>
                </span>
                {item.alternatives.length > 0 && (
                  <span className="text-xs text-ink-muted">
                    {t("plan.or", { names: joinList(item.alternatives.map((alt) => foodName(alt.food, locale)), locale) })}
                  </span>
                )}
              </span>
            ))}
          </span>
        </Link>
      ))}

      <div className={CARD}>
        <PatientRow href="/patient/plan/shopping" icon={ShoppingBasket} title={t("shopping.title")} subtitle={t("shopping.subtitle")} />
      </div>
    </main>
  );
}
