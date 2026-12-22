"use client";

import { useEffect, useState } from "react";
import { Plus, Search, SearchX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { searchFoods } from "@/lib/patient/api";
import { foodName, formatNumber } from "@/lib/patient/names";
import type { PatientFood } from "@/lib/patient/types";
import { CARD, PatientEmpty, PatientError, PatientSkeleton } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";

/** Type a food's name, tap the one meant. `term` is what to search once typing pauses. */
export function useFoodSearch() {
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  return { query, setQuery, term: term.length >= 2 && query.trim() ? term : "" };
}

export function FoodSearchField({ value, onChange, autoFocus = false }: { value: string; onChange: (value: string) => void; autoFocus?: boolean }) {
  const t = useTranslations("patient.log");

  return (
    <div className="relative">
      <Search size={20} strokeWidth={1.75} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
      <input
        type="text"
        inputMode="search"
        autoComplete="off"
        autoFocus={autoFocus}
        enterKeyHint="search"
        aria-label={t("search")}
        placeholder={t("placeholder")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-14 w-full rounded-panel border border-border bg-card ps-12 pe-4 text-base text-ink shadow-panel outline-none placeholder:text-ink-muted focus:border-primary focus:ring-4 focus:ring-primary/10"
      />
    </div>
  );
}

export function FoodResults({ term, onPick }: { term: string; onPick: (food: PatientFood) => void }) {
  const t = useTranslations("patient.log");
  const results = usePatientQuery(`foods:${term}`, (fetcher) => searchFoods(fetcher, term));

  if (results.loading) return <PatientSkeleton rows={4} />;
  if (!results.data) return <PatientError error={results.error ?? "error"} onRetry={results.reload} />;
  if (results.data.length === 0) return <PatientEmpty icon={SearchX} title={t("nothing", { term })} body={t("nothingHint")} />;

  return <FoodList foods={results.data} onPick={onPick} />;
}

export function FoodList({ foods, onPick }: { foods: PatientFood[]; onPick: (food: PatientFood) => void }) {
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
