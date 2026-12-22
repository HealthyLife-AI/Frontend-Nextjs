"use client";

import { useDeferredValue, useEffect, useState, type ReactNode } from "react";
import { Minus, Plus, Search, SearchX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { useRouter } from "@/i18n/navigation";
import type { MealName } from "@/lib/mealPlans/types";
import { getLatestLogs, searchFoods } from "@/lib/patient/api";
import { inServings, mealAtHour, recentFoods } from "@/lib/patient/logFood";
import { foodName, formatNumber } from "@/lib/patient/names";
import type { PatientFood } from "@/lib/patient/types";
import { MealIcon } from "./MealIcon";
import { CARD, Chip, PatientEmpty, PatientError, PatientSkeleton, PatientTitle } from "./PatientUi";
import { useMealLogging } from "./useMealLogging";
import { usePatientQuery } from "./usePatientQuery";

/** Something eaten outside the plan: find it (recent ones first), say how much, done. */
export function LogFood() {
  const t = useTranslations("patient.log");
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [food, setFood] = useState<PatientFood | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  if (food) return <Amount food={food} onBack={() => setFood(null)} />;

  return (
    <main className="flex flex-col gap-4 pb-8">
      <PatientTitle title={t("title")} back="/patient" />
      <div className="relative">
        <Search size={20} strokeWidth={1.75} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <input
          type="text"
          inputMode="search"
          autoComplete="off"
          autoFocus
          enterKeyHint="search"
          aria-label={t("search")}
          placeholder={t("placeholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-14 w-full rounded-panel border border-border bg-card ps-12 pe-4 text-base text-ink shadow-panel outline-none placeholder:text-ink-muted focus:border-primary focus:ring-4 focus:ring-primary/10"
        />
      </div>
      {term.length >= 2 ? <Results term={term} onPick={setFood} /> : <Recent onPick={setFood} />}
    </main>
  );
}

function Recent({ onPick }: { onPick: (food: PatientFood) => void }) {
  const t = useTranslations("patient.log");
  const latest = usePatientQuery("logs:latest", getLatestLogs);
  const foods = recentFoods(latest.data ?? [], 6);

  if (foods.length === 0) return <p className="px-6 pt-4 text-center text-sm leading-relaxed text-ink-muted">{t("hint")}</p>;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-bold text-ink-soft">{t("recent")}</h2>
      <FoodList foods={foods} onPick={onPick} />
    </section>
  );
}

function Results({ term, onPick }: { term: string; onPick: (food: PatientFood) => void }) {
  const t = useTranslations("patient.log");
  const shown = useDeferredValue(term);
  const results = usePatientQuery(`foods:${shown}`, (fetcher) => searchFoods(fetcher, shown));

  if (results.loading) return <PatientSkeleton rows={4} />;
  if (!results.data) return <PatientError error={results.error ?? "error"} onRetry={results.reload} />;
  if (results.data.length === 0) return <PatientEmpty icon={SearchX} title={t("nothing", { term: shown })} body={t("nothingHint")} />;

  return <FoodList foods={results.data} onPick={onPick} />;
}

function FoodList({ foods, onPick }: { foods: PatientFood[]; onPick: (food: PatientFood) => void }) {
  const t = useTranslations("patient.log");
  const locale = useLocale();

  return (
    <ul className={`${CARD} divide-y divide-divider`}>
      {foods.map((food) => (
        <li key={food.id}>
          <button type="button" onClick={() => onPick(food)} className="flex min-h-15 w-full items-center gap-3 px-4 py-2.5 text-start active:bg-canvas">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium text-ink">{foodName(food, locale)}</span>
              <span className="text-xs text-ink-muted">{t("per100", { value: formatNumber(Math.round(food.calories_per_100g), locale) })}</span>
            </span>
            <Plus size={20} strokeWidth={1.75} className="shrink-0 text-primary" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

const MEALS: MealName[] = ["breakfast", "snack", "lunch", "dinner"];
const GRAMS = { start: 100, step: 10, min: 10, max: 2000, quick: [50, 100, 150, 200] };
const SERVINGS = { start: 1, step: 0.5, min: 0.5, max: 10, quick: [0.5, 1, 1.5, 2] };

function Amount({ food, onBack }: { food: PatientFood; onBack: () => void }) {
  const t = useTranslations("patient.log");
  const tMeals = useTranslations("patient.meals");
  const locale = useLocale();
  const router = useRouter();
  const { logFood } = useMealLogging();
  const servings = inServings(food);
  const range = servings ? SERVINGS : GRAMS;
  const [amount, setAmount] = useState(range.start);
  const [meal, setMeal] = useState<MealName>(() => mealAtHour(new Date().getHours()));
  const [saving, setSaving] = useState(false);
  const name = foodName(food, locale);
  const grams = servings ? (food.serving_g ? amount * food.serving_g : null) : amount;
  const label = (value: number) => (servings ? t("servings", { value: formatNumber(value, locale) }) : t("gramsLong", { value: formatNumber(value, locale) }));
  const change = (by: number) => setAmount((current) => Math.min(range.max, Math.max(range.min, current + by)));

  async function save() {
    setSaving(true);
    if (await logFood(food, amount, meal, name)) router.push("/patient");
    else setSaving(false);
  }

  return (
    <main className="flex flex-1 flex-col gap-4 pb-28">
      <div className="flex flex-col items-start gap-1 py-2">
        <button type="button" onClick={onBack} className="min-h-11 text-sm font-semibold text-mkt-teal-deep">
          {t("otherFood")}
        </button>
        <h1 className="text-2xl font-bold text-ink">{name}</h1>
      </div>

      <section className={`${CARD} flex flex-col gap-4 p-5`}>
        <h2 className="text-sm font-bold text-ink-soft">{t("howMuch")}</h2>
        <div className="flex items-center justify-between gap-3">
          <StepButton label={t("less")} onClick={() => change(-range.step)} disabled={amount <= range.min}>
            <Minus size={22} strokeWidth={2} aria-hidden="true" />
          </StepButton>
          <p aria-live="polite" className="text-center">
            <span className="block text-3xl font-bold text-ink">{label(amount)}</span>
            {grams !== null && <span className="text-sm text-ink-muted">{t("about", { value: formatNumber(Math.round((grams * food.calories_per_100g) / 100), locale) })}</span>}
          </p>
          <StepButton label={t("more")} onClick={() => change(range.step)} disabled={amount >= range.max}>
            <Plus size={22} strokeWidth={2} aria-hidden="true" />
          </StepButton>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {range.quick.map((value) => (
            <Chip key={value} active={amount === value} onClick={() => setAmount(value)}>
              {label(value)}
            </Chip>
          ))}
        </div>
      </section>

      <section className={`${CARD} flex flex-col gap-3 p-5`}>
        <h2 className="text-sm font-bold text-ink-soft">{t("when")}</h2>
        <div className="grid grid-cols-2 gap-2">
          {MEALS.map((option) => (
            <Chip key={option} active={meal === option} onClick={() => setMeal(option)}>
              <MealIcon name={option} size={18} />
              {tMeals(option)}
            </Chip>
          ))}
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-card/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <Button type="button" onClick={save} isLoading={saving} className="mx-auto flex h-13 w-full max-w-[448px] text-base">
          {t("save")}
        </Button>
      </div>
    </main>
  );
}

function StepButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-14 items-center justify-center rounded-full bg-mkt-mint-bg text-mkt-teal-deep transition active:scale-95 disabled:opacity-40"
    >
      {children}
    </button>
  );
}
