"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { getLogsForDay, getPlan, logMealItem } from "@/lib/patient/api";
import { chosenItems, mealLogPayloads, type MealLogPayload, type Picks } from "@/lib/patient/logMeal";
import { foodName, formatNumber } from "@/lib/patient/names";
import { isoDate, loggedItemIds, mealIsLogged } from "@/lib/patient/today";
import type { PatientMeal } from "@/lib/patient/types";
import { usePatientAuth } from "./PatientAuthProvider";
import { RecipeDetails } from "./RecipeDetails";

type Load = { kind: "loading" } | { kind: "missing" } | { kind: "error" } | { kind: "ready"; meal: PatientMeal; logged: boolean };

/**
 * One plan meal: each item with its alternatives to swap to, the recipe of the
 * chosen one, and a single "I ate this" button that logs the whole meal.
 */
export function MealDetail({ mealId }: { mealId: number }) {
  const t = useTranslations("patient.meal");
  const tMeals = useTranslations("patient.meals");
  const locale = useLocale();
  const router = useRouter();
  const { patientFetch } = usePatientAuth();
  const [state, setState] = useState<Load>({ kind: "loading" });
  const [picks, setPicks] = useState<Picks>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<"offline" | "error" | null>(null);
  const pending = useRef<MealLogPayload[] | null>(null);

  const load = useCallback(async () => {
    try {
      const [plan, logs] = await Promise.all([getPlan(patientFetch), getLogsForDay(patientFetch, isoDate(new Date()))]);
      if (!plan.ok || !logs.ok) return setState({ kind: "error" });
      const meal = plan.data?.meals.find((m) => m.id === mealId);
      setState(meal ? { kind: "ready", meal, logged: mealIsLogged(meal, loggedItemIds(logs.data)) } : { kind: "missing" });
    } catch {
      setState({ kind: "error" });
    }
  }, [mealId, patientFetch]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading on mount
    load();
  }, [load]);

  async function logMeal(meal: PatientMeal) {
    setSaving(true);
    setFailed(null);
    // The same keys on a retry, so entries that already reached the server are not doubled.
    pending.current ??= mealLogPayloads(chosenItems(meal, picks), () => crypto.randomUUID());
    try {
      const results = await Promise.all(pending.current.map((payload) => logMealItem(patientFetch, payload)));
      if (results.every((r) => r.ok)) {
        router.push("/patient");
        return;
      }
      setFailed("error");
    } catch {
      setFailed(navigator.onLine ? "error" : "offline");
    }
    setSaving(false);
  }

  if (state.kind === "loading") return <p className="py-10 text-center text-sm text-ink-muted">{t("loading")}</p>;
  if (state.kind !== "ready") {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-sm text-ink">{state.kind === "missing" ? t("missing") : t("error")}</p>
        <Link href="/patient" className="min-h-11 px-4 py-2 text-sm font-semibold text-mkt-teal-deep">
          {t("back")}
        </Link>
      </div>
    );
  }

  const { meal, logged } = state;
  const chosen = chosenItems(meal, picks);
  const total = chosen.reduce((sum, item) => sum + item.macros.calories, 0);

  return (
    <main className="flex flex-1 flex-col gap-3 pb-28">
      <Link href="/patient" className="self-start py-2 text-sm font-semibold text-mkt-teal-deep">
        {t("back")}
      </Link>
      <h1 className="text-xl font-bold text-ink">{tMeals(meal.name)}</h1>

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
          {failed && (
            <p role="alert" className="text-center text-sm text-status-late-ink">
              {failed === "offline" ? t("offline") : t("failed")}
            </p>
          )}
          {logged ? (
            <p className="py-3 text-center font-semibold text-status-on-track-ink">{t("alreadyLogged")}</p>
          ) : (
            <Button type="button" onClick={() => logMeal(meal)} isLoading={saving} className="h-12 w-full text-[15px]">
              {t("log", { kcal: formatNumber(Math.round(total), locale) })}
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
