"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ChevronLeft, Circle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { getConsent, getLogsForDay, getPlan } from "@/lib/patient/api";
import { foodName, formatNumber } from "@/lib/patient/names";
import { isoDate, loggedItemIds, mealIsLogged, mealsForDay } from "@/lib/patient/today";
import type { ConsentState, PatientPlan } from "@/lib/patient/types";
import { ConsentCard } from "./ConsentCard";
import { usePatientAuth } from "./PatientAuthProvider";

type Load =
  | { kind: "loading" }
  | { kind: "consent"; consent: ConsentState }
  | { kind: "ready"; plan: PatientPlan | null; logged: Set<number> }
  | { kind: "error"; offline: boolean };

/** Today's meals from the active plan, each marked once it is logged; opens the meal to log or swap. */
export function TodayPlan() {
  const t = useTranslations("patient.today");
  const tMeals = useTranslations("patient.meals");
  const locale = useLocale();
  const { patientFetch } = usePatientAuth();
  const [state, setState] = useState<Load>({ kind: "loading" });

  const load = useCallback(async () => {
    setState({ kind: "loading" });
    try {
      const consent = await getConsent(patientFetch);
      if (consent.ok && consent.data.required) {
        setState({ kind: "consent", consent: consent.data });
        return;
      }
      const [plan, logs] = await Promise.all([getPlan(patientFetch), getLogsForDay(patientFetch, isoDate(new Date()))]);
      if (!plan.ok || !logs.ok) {
        setState({ kind: "error", offline: false });
        return;
      }
      setState({ kind: "ready", plan: plan.data, logged: loggedItemIds(logs.data) });
    } catch {
      setState({ kind: "error", offline: typeof navigator !== "undefined" && !navigator.onLine });
    }
  }, [patientFetch]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading on mount
    load();
  }, [load]);

  if (state.kind === "loading") return <p className="py-10 text-center text-sm text-ink-muted">{t("loading")}</p>;
  if (state.kind === "consent") return <ConsentCard consent={state.consent} onAccepted={load} />;
  if (state.kind === "error") {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-panel bg-card p-6 text-center shadow-panel">
        <p className="text-sm text-ink">{state.offline ? t("offline") : t("error")}</p>
        <button type="button" onClick={load} className="min-h-11 rounded-control px-4 text-sm font-semibold text-mkt-teal-deep">
          {t("retry")}
        </button>
      </div>
    );
  }
  if (!state.plan) return <p className="rounded-panel bg-card p-6 text-center text-sm text-ink-soft shadow-panel">{t("noPlan")}</p>;

  const meals = mealsForDay(state.plan, new Date());
  const done = meals.filter((meal) => mealIsLogged(meal, state.logged)).length;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h1 className="text-xl font-bold text-ink">{t("title")}</h1>
        <p className="text-sm text-ink-muted">{t("progress", { done, total: meals.length })}</p>
      </div>
      {meals.map((meal) => {
        const logged = mealIsLogged(meal, state.logged);
        const Icon = logged ? CheckCircle2 : Circle;
        return (
          <Link
            key={meal.id}
            href={`/patient/meals/${meal.id}`}
            className="flex min-h-16 items-center gap-3 rounded-panel bg-card p-4 shadow-panel active:bg-canvas"
          >
            <Icon size={24} strokeWidth={1.75} className={logged ? "text-accent" : "text-ink-muted"} aria-hidden="true" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold text-ink">{tMeals(meal.name)}</span>
              <span className="truncate text-sm text-ink-soft">
                {meal.items.map((item) => foodName(item.food, locale)).join(locale === "ar" ? "، " : ", ")}
              </span>
              <span className="text-xs text-ink-muted">
                {t("kcal", { value: formatNumber(Math.round(meal.macros.calories), locale) })}
                {logged ? ` · ${t("logged")}` : ""}
              </span>
            </span>
            <ChevronLeft size={20} strokeWidth={1.75} className="text-ink-muted ltr:-scale-x-100" aria-hidden="true" />
          </Link>
        );
      })}
      {meals.length === 0 && <p className="text-center text-sm text-ink-soft">{t("noMealsToday")}</p>}
    </section>
  );
}
