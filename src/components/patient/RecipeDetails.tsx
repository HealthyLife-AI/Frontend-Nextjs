"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getRecipePhoto } from "@/lib/patient/api";
import { foodName, formatNumber } from "@/lib/patient/names";
import type { PlanRecipe } from "@/lib/patient/types";
import { usePatientAuth } from "./PatientAuthProvider";

/** A recipe item's photo, ingredients and steps (the same card the app shows on the meal screen). */
export function RecipeDetails({ recipe, foodId }: { recipe: PlanRecipe; foodId: number }) {
  const t = useTranslations("patient.recipe");
  const locale = useLocale();
  const { patientFetch } = usePatientAuth();
  const [photo, setPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (!recipe.photo_url) return;
    let url: string | null = null;
    let active = true;
    getRecipePhoto(patientFetch, foodId)
      .then((blob) => {
        if (!blob || !active) return;
        url = URL.createObjectURL(blob);
        setPhoto(url);
      })
      .catch(() => null);

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [recipe.photo_url, foodId, patientFetch]);

  return (
    <div className="mt-3 flex flex-col gap-3 rounded-field bg-canvas p-3">
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element -- an in-memory blob URL, not a remote image next/image can optimise
        <img src={photo} alt="" className="h-44 w-full rounded-field object-cover" />
      )}
      <p className="text-sm text-ink-muted">{t("servings", { count: recipe.servings })}</p>
      {recipe.ingredients.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-ink">{t("ingredients")}</h3>
          <ul className="mt-1 list-disc ps-5 text-sm text-ink-soft">
            {recipe.ingredients.map((line, i) => (
              <li key={i}>
                {foodName(line, locale)} · {formatNumber(Math.round(line.quantity_g), locale)} {t("grams")}
                {line.note ? ` (${line.note})` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
      {recipe.instructions.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-ink">{t("steps")}</h3>
          <ol className="mt-1 list-decimal ps-5 text-sm text-ink-soft">
            {recipe.instructions.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
