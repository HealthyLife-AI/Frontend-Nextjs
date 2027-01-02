"use client";

import { Check, ClipboardList, PartyPopper, Plus, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { joinList } from "@/lib/format/text";
import { foodName, formatDay, formatNumber } from "@/lib/patient/names";
import { loggedItemIds, mealIsLogged, mealsForDay, nextMeal } from "@/lib/patient/today";
import type { PatientMeal, PatientMealLog } from "@/lib/patient/types";
import { MealIcon } from "./MealIcon";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, PatientEmpty, PatientError, PatientSkeleton } from "./PatientUi";
import { TodayNotices } from "./TodayNotices";
import { useMealLogging, usePlan, useTodayLogs } from "./useMealLogging";

/**
 * Today: how far the day is, then the one meal that matters now with a
 * single "I ate it" button, then the rest of the day. A meal eaten as
 * planned is one tap; opening it is only for a swap or the recipe.
 */
export function TodayPlan() {
  const t = useTranslations("patient.today");
  const plan = usePlan();
  const logs = useTodayLogs();
  const { log, remove, busy } = useMealLogging();

  if (plan.data === undefined || logs.data === undefined) {
    const error = plan.error ?? logs.error;
    if (!error) return <PatientSkeleton hero />;
    return (
      <PatientError
        error={error}
        onRetry={() => {
          plan.reload();
          logs.reload();
        }}
      />
    );
  }

  const now = new Date();
  const meals = plan.data ? mealsForDay(plan.data, now) : [];
  const logged = loggedItemIds(logs.data);
  const next = nextMeal(meals, logged, now);
  const others = logs.data.filter((entry) => entry.meal_item_id === null);
  const eaten = logs.data.reduce((sum, entry) => sum + entry.macros.calories, 0);

  return (
    <main className="flex flex-col gap-4">
      <DayCard done={meals.filter((m) => mealIsLogged(m, logged)).length} total={meals.length} eaten={eaten} planned={meals.reduce((s, m) => s + m.macros.calories, 0)} />

      {!plan.data && <PatientEmpty icon={ClipboardList} title={t("noPlanTitle")} body={t("noPlan")} />}
      {plan.data && meals.length === 0 && <PatientEmpty icon={ClipboardList} title={t("noMealsToday")} />}
      {next && <NextMeal meal={next} busy={busy === next.id} onLog={() => log(next)} />}
      {meals.length > 0 && !next && <PatientEmpty icon={PartyPopper} title={t("allDoneTitle")} body={t("allDone")} />}
      <TodayNotices />

      {meals.length > (next ? 1 : 0) && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-sm font-bold text-ink-soft">{next ? t("restOfDay") : t("title")}</h2>
          <ul className={`${CARD} divide-y divide-divider`}>
            {meals
              .filter((meal) => meal.id !== next?.id)
              .map((meal) => (
                <MealRow key={meal.id} meal={meal} logged={mealIsLogged(meal, logged)} busy={busy === meal.id} onLog={() => log(meal)} />
              ))}
          </ul>
        </section>
      )}

      {others.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-sm font-bold text-ink-soft">{t("others")}</h2>
          <ul className={`${CARD} divide-y divide-divider`}>
            {others.map((entry) => (
              <OtherRow key={entry.id} entry={entry} onRemove={() => remove([entry])} />
            ))}
          </ul>
        </section>
      )}

      <Link
        href="/patient/log"
        className="flex min-h-14 items-center justify-center gap-2 rounded-panel border border-dashed border-primary/50 text-sm font-semibold text-mkt-teal-deep active:bg-mkt-mint-bg"
      >
        <Plus size={20} strokeWidth={2} aria-hidden="true" />
        {t("ateOther")}
      </Link>
    </main>
  );
}

function OtherRow({ entry, onRemove }: { entry: PatientMealLog; onRemove: () => void }) {
  const t = useTranslations("patient");
  const locale = useLocale();
  const name = foodName(entry.food, locale);

  return (
    <li className="flex min-h-14 items-center gap-3 ps-4 pe-1">
      <span className="flex min-w-0 flex-1 flex-col py-2">
        <span className="truncate font-medium text-ink">{name}</span>
        <span className="text-xs text-ink-muted">
          {t("meal.amount", { grams: formatNumber(Math.round(entry.quantity_grams), locale), kcal: formatNumber(Math.round(entry.macros.calories), locale) })}
        </span>
      </span>
      <button type="button" onClick={onRemove} aria-label={t("today.remove", { name })} className="flex size-12 items-center justify-center rounded-full text-ink-muted active:bg-canvas">
        <X size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </li>
  );
}

const RADIUS = 34;
const AROUND = 2 * Math.PI * RADIUS;

function DayCard({ done, total, eaten, planned }: { done: number; total: number; eaten: number; planned: number }) {
  const t = useTranslations("patient");
  const locale = useLocale();
  const { user } = usePatientAuth();
  const number = (value: number) => formatNumber(Math.round(value), locale);

  return (
    <section className="relative overflow-hidden rounded-panel bg-gradient-to-br from-primary to-mkt-teal-deep p-5 text-white shadow-brand">
      <span aria-hidden="true" className="absolute -end-10 -top-16 size-44 rounded-full bg-mkt-glow/15" />
      <div className="relative flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-white/85">{formatDay(new Date(), locale)}</p>
          <h1 className="mt-0.5 truncate text-2xl font-bold">{t("hello", { name: user?.name.trim().split(/\s+/)[0] ?? "" })}</h1>
          {total > 0 && (
            <p className="mt-3 text-sm text-white/90">
              {t.rich("today.eaten", { eaten: number(eaten), planned: number(planned), b: (chunks) => <b className="text-lg text-white">{chunks}</b> })}
            </p>
          )}
        </div>
        {total > 0 && (
          <div className="relative size-20 shrink-0" role="img" aria-label={t("today.progress", { done, total })}>
            <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden="true">
              <circle cx="40" cy="40" r={RADIUS} fill="none" strokeWidth="7" className="stroke-white/20" />
              <circle
                cx="40"
                cy="40"
                r={RADIUS}
                fill="none"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={AROUND}
                strokeDashoffset={AROUND * (1 - done / total)}
                className={`stroke-mkt-glow transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none ${done === 0 ? "opacity-0" : ""}`}
              />
            </svg>
            <span dir="ltr" className="absolute inset-0 flex items-center justify-center text-lg font-bold" aria-hidden="true">
              {done}/{total}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

function NextMeal({ meal, busy, onLog }: { meal: PatientMeal; busy: boolean; onLog: () => void }) {
  const t = useTranslations("patient");
  const locale = useLocale();

  return (
    <section className={`${CARD} flex flex-col gap-4 p-5`}>
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-field bg-mkt-mint-bg text-mkt-teal-deep">
          <MealIcon name={meal.name} size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-mkt-teal-deep">{t("today.next")}</p>
          <h2 className="text-xl font-bold text-ink">{t(`meals.${meal.name}`)}</h2>
        </div>
        <p className="shrink-0 text-sm text-ink-muted">{t("today.kcal", { value: formatNumber(Math.round(meal.macros.calories), locale) })}</p>
      </div>
      <ul className="flex flex-col gap-2 text-[15px]">
        {meal.items.map((item) => (
          <li key={item.id} className="flex items-baseline justify-between gap-3">
            <span className="text-ink">{foodName(item.food, locale)}</span>
            <span className="shrink-0 text-sm text-ink-muted">{t("grams", { value: formatNumber(Math.round(item.quantity_grams), locale) })}</span>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button type="button" onClick={onLog} isLoading={busy} className="h-13 flex-1 text-base">
          {!busy && <Check size={20} strokeWidth={2.25} aria-hidden="true" />}
          {t("today.ate")}
        </Button>
        <Link
          href={`/patient/meals/${meal.id}`}
          className="flex h-13 items-center justify-center rounded-field border border-primary/40 px-4 text-sm font-semibold text-mkt-teal-deep active:bg-mkt-mint-bg"
        >
          {t("today.change")}
        </Link>
      </div>
    </section>
  );
}

function MealRow({ meal, logged, busy, onLog }: { meal: PatientMeal; logged: boolean; busy: boolean; onLog: () => void }) {
  const t = useTranslations("patient");
  const locale = useLocale();
  const name = t(`meals.${meal.name}`);

  return (
    <li className="flex items-center gap-1 pe-2">
      <Link href={`/patient/meals/${meal.id}`} className="flex min-h-18 min-w-0 flex-1 items-center gap-3 py-3 ps-4 active:bg-canvas">
        <span className={logged ? "text-status-on-track-ink" : "text-ink-muted"}>
          <MealIcon name={meal.name} size={22} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="font-semibold text-ink">{name}</span>
          <span className="truncate text-sm text-ink-muted">{joinList(meal.items.map((item) => foodName(item.food, locale)), locale)}</span>
        </span>
      </Link>
      {logged ? (
        <span className="flex items-center gap-1 px-2 text-xs font-semibold text-status-on-track-ink">
          <Check size={16} strokeWidth={2.5} aria-hidden="true" />
          {t("today.logged")}
        </span>
      ) : (
        <button
          type="button"
          onClick={onLog}
          disabled={busy}
          aria-label={t("today.logMeal", { meal: name })}
          className="flex size-12 shrink-0 items-center justify-center rounded-full disabled:opacity-50"
        >
          <span className={`flex size-8 items-center justify-center rounded-full border-2 border-primary/40 text-primary active:bg-mkt-mint-bg ${busy ? "animate-pulse" : ""}`}>
            <Check size={16} strokeWidth={2.5} aria-hidden="true" />
          </span>
        </button>
      )}
    </li>
  );
}
