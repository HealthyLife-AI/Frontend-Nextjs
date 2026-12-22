"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { chosenItems, type Picks } from "@/lib/patient/logMeal";
import { foodName, formatNumber } from "@/lib/patient/names";
import { dayIndexOf, loggedItemIds, mealIsLogged } from "@/lib/patient/today";
import { PatientError, PatientSkeleton, PatientTitle } from "./PatientUi";
import { RecipeDetails } from "./RecipeDetails";
import { useMealLogging, usePlan, useTodayLogs } from "./useMealLogging";

/**
 * One plan meal: each item with its alternatives to swap to, the recipe of the
 * chosen one, and a single "I ate this" button that logs the whole meal.
 */
export function MealDetail({ mealId }: { mealId: number }) {
  const t = useTranslations("patient.meal");
  const tMeals = useTranslations("patient.meals");
  const locale = useLocale();
  const router = useRouter();
  const plan = usePlan();
  const logs = useTodayLogs();
  const { log, remove, busy } = useMealLogging();
  const [picks, setPicks] = useState<Picks>({});

  if (plan.data === undefined || logs.data === undefined) {
    const error = plan.error ?? logs.error;
    return error ? <PatientError error={error} onRetry={() => Promise.all([plan.reload(), logs.reload()])} /> : <PatientSkeleton rows={4} />;
  }

  const meal = plan.data?.meals.find((m) => m.id === mealId);
  if (!meal) {
    return (
      <main>
        <PatientTitle title={t("missing")} back="/patient" />
      </main>
    );
  }

  const isToday = meal.day_index === null || meal.day_index === dayIndexOf(new Date());
  const logged = isToday && mealIsLogged(meal, loggedItemIds(logs.data));
  const itemIds = new Set(meal.items.flatMap((item) => [item.id, ...item.alternatives.map((alt) => alt.id)]));
  const mealLogs = logs.data.filter((entry) => entry.meal_item_id !== null && itemIds.has(entry.meal_item_id));
  const chosen = chosenItems(meal, picks);
  const total = chosen.reduce((sum, item) => sum + item.macros.calories, 0);

  return (
    <main className="flex flex-1 flex-col gap-3 pb-28">
      <PatientTitle title={tMeals(meal.name)} subtitle={meal.items.some((item) => item.alternatives.length > 0) && !logged ? t("choose") : undefined} back={isToday ? "/patient" : "/patient/plan"} />

      {meal.items.map((item, index) => {
        const options = [item, ...item.alternatives];
        const pick = picks[item.id] ?? 0;
        const current = chosen[index];
        return (
          <fieldset key={item.id} className="rounded-panel bg-card p-4 shadow-panel">
            {options.length > 1 && <legend className="sr-only">{t("choose")}</legend>}
            <div className="flex flex-col gap-2">
              {options.map((option, o) => (
                <label
                  key={option.id}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-field border px-3 py-2 ${
                    pick === o ? "border-primary bg-primary/5" : "border-border"
                  } ${options.length === 1 ? "pointer-events-none border-transparent px-0" : ""}`}
                >
                  {options.length > 1 && (
                    <input
                      type="radio"
                      name={`item-${item.id}`}
                      checked={pick === o}
                      onChange={() => setPicks((p) => ({ ...p, [item.id]: o }))}
                      className="size-5 accent-primary"
                    />
                  )}
                  <span className="flex flex-1 flex-col">
                    <span className="font-semibold text-ink">
                      {/* A real space: with a margin alone, Arabic letters join across the span. */}
                      {foodName(option.food, locale)}{" "}
                      {o > 0 && <span className="ms-1 text-xs font-normal text-ink-muted">{t("swap")}</span>}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {t("amount", {
                        grams: formatNumber(Math.round(option.quantity_grams), locale),
                        kcal: formatNumber(Math.round(option.macros.calories), locale),
                      })}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {current.recipe && <RecipeDetails recipe={current.recipe} foodId={current.food.id} />}
          </fieldset>
        );
      })}

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-card/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-[480px] flex-col gap-2">
          {!isToday ? (
            <p className="py-3 text-center text-sm text-ink-soft">{t("otherDay")}</p>
          ) : logged ? (
            <div className="flex items-center justify-between gap-3">
              <p className="py-3 font-semibold text-status-on-track-ink">{t("alreadyLogged")}</p>
              <button type="button" onClick={() => remove(mealLogs)} className="min-h-11 rounded-field px-3 text-sm font-semibold text-status-late-ink">
                {t("removeLog")}
              </button>
            </div>
          ) : (
            <Button type="button" onClick={async () => (await log(meal, picks)) && router.push("/patient")} isLoading={busy === meal.id} className="h-13 w-full text-base">
              {t("log", { kcal: formatNumber(Math.round(total), locale) })}
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
