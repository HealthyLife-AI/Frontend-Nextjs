"use client";

import { useState } from "react";
import { ThumbsDown, ThumbsUp, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Segmented } from "@/components/ui/Segmented";
import { getFoodPreferences, saveFoodPreferences } from "@/lib/patient/api";
import type { FoodPreference, FoodPreferenceLists } from "@/lib/patient/account";
import { patientCache } from "@/lib/patient/cache";
import { foodName } from "@/lib/patient/names";
import type { PatientFood } from "@/lib/patient/types";
import { FoodResults, FoodSearchField, useFoodSearch } from "./FoodSearch";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, PatientError, PatientSkeleton, PatientTitle } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";
import { useSaver } from "./useSaver";

type Kind = keyof FoodPreferenceLists;

/** Foods the patient likes or avoids, saved as each one is added or removed. */
export function FoodPreferences() {
  const t = useTranslations("patient.food");
  const { patientFetch } = usePatientAuth();
  const { save, saving } = useSaver();
  const lists = usePatientQuery("food", getFoodPreferences);
  const { query, setQuery, term } = useFoodSearch();
  const [kind, setKind] = useState<Kind>("likes");

  if (lists.data === undefined) return lists.error ? <PatientError error={lists.error} onRetry={lists.reload} /> : <PatientSkeleton rows={3} />;
  const data = lists.data;

  /** The server replaces the patient's own rows with exactly these; the nutritionist's are not sent. */
  const own = (list: FoodPreference[], without: number) => list.filter((p) => p.source === "patient" && p.food_id !== without).map((p) => p.food_id);

  async function change(foodId: number, addTo: Kind | null) {
    const body = { likes: own(data.likes, foodId), dislikes: own(data.dislikes, foodId) };
    if (addTo) body[addTo].push(foodId);
    await save(
      async () => {
        const result = await saveFoodPreferences(patientFetch, body);
        if (result.ok) patientCache.set<FoodPreferenceLists>("food", () => result.data);
        return result;
      },
      addTo ? t("added") : t("removed")
    );
  }

  async function add(food: PatientFood) {
    setQuery("");
    await change(food.id, kind);
  }

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("title")} back="/patient/account" />
      <Segmented
        label={t("title")}
        value={kind}
        onChange={setKind}
        options={[
          { value: "likes", label: t("likes") },
          { value: "dislikes", label: t("dislikes") },
        ]}
      />
      <FoodSearchField value={query} onChange={setQuery} />
      {term ? <FoodResults term={term} onPick={add} /> : <Chosen kind={kind} foods={data[kind]} busy={saving} onRemove={(id) => change(id, null)} />}
      <p className="px-2 text-center text-sm leading-relaxed text-ink-muted">{t("allergyNote")}</p>
    </main>
  );
}

function Chosen({ kind, foods, busy, onRemove }: { kind: Kind; foods: FoodPreference[]; busy: boolean; onRemove: (id: number) => void }) {
  const t = useTranslations("patient.food");
  const locale = useLocale();
  const Icon = kind === "likes" ? ThumbsUp : ThumbsDown;

  if (foods.length === 0) return <p className="px-6 py-4 text-center text-sm text-ink-muted">{t(kind === "likes" ? "noLikes" : "noDislikes")}</p>;

  return (
    <ul className={`${CARD} divide-y divide-divider`}>
      {foods.map((food) => (
        <li key={`${food.food_id}-${food.source}`} className="flex min-h-14 items-center gap-3 ps-4 pe-1">
          <Icon size={18} strokeWidth={1.75} className="shrink-0 text-mkt-teal-deep" aria-hidden="true" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-medium text-ink">{foodName(food, locale)}</span>
            {food.source === "nutritionist" && <span className="text-xs text-ink-muted">{t("byNutritionist")}</span>}
          </span>
          {food.source === "patient" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onRemove(food.food_id)}
              aria-label={t("remove", { name: foodName(food, locale) })}
              className="flex size-12 items-center justify-center rounded-full text-ink-muted active:bg-canvas disabled:opacity-50"
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
