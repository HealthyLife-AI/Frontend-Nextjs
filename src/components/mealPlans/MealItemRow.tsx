"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Repeat, Trash2 } from "lucide-react";
import type { Food } from "@/lib/clients/types";
import { AllergenNotice, PreferenceNote, useAllergenChecks } from "./AllergenChecks";
import { FoodAutocomplete } from "./FoodAutocomplete";
import { FoodTagBadges } from "@/components/foods/FoodTagBadges";
import { KitchenStar } from "@/components/foods/KitchenStar";
import { displayCalories, displayGrams, foodName, itemMacros, type EditableItem } from "./mealSlots";

/**
 * One planned item and its permitted alternatives (BR-4), indented
 * beneath it exactly as the approved Stitch reference shows — nested
 * visually because that's the actual relationship, not a flat list with
 * a badge.
 *
 * On a phone a row is two lines: the whole name, never cut, then the calories
 * and finger-sized buttons. From `sm` it is one line and a long name is cut
 * (the full one is its tooltip).
 */
export function MealItemRow({
  item,
  onChange,
  onRemove,
}: {
  item: EditableItem;
  onChange: (next: EditableItem) => void;
  onRemove: () => void;
}) {
  const t = useTranslations("planDesigner");
  const locale = useLocale();
  const [addingAlternative, setAddingAlternative] = useState(false);
  const { checks, nutritionFor } = useAllergenChecks();

  function addAlternative(food: Food, quantityGrams: number) {
    onChange({ ...item, alternatives: [...item.alternatives, { food, quantityGrams, alternatives: [] }] });
    setAddingAlternative(false);
  }

  function removeAlternative(index: number) {
    onChange({ ...item, alternatives: item.alternatives.filter((_, i) => i !== index) });
  }

  /** "تبديل" in the reference — promotes this alternative to the planned item, demoting the current one to take its place. */
  function promoteAlternative(index: number) {
    const promoted = item.alternatives[index];
    const rest = item.alternatives.filter((_, i) => i !== index);
    const demoted: EditableItem = { food: item.food, quantityGrams: item.quantityGrams, alternatives: [] };
    onChange({ ...promoted, alternatives: [demoted, ...rest] });
  }

  const macros = itemMacros(item);

  return (
    <div className="flex flex-col gap-1.5 rounded-field p-1">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-field bg-canvas/60 px-3 py-2">
        <div className="flex min-w-0 basis-full flex-wrap items-baseline gap-x-2 sm:min-w-[7rem] sm:flex-1 sm:basis-0">
          <span className="min-w-0 max-w-full break-words text-sm sm:truncate font-semibold text-ink" title={foodName(item.food, locale)}>
            {foodName(item.food, locale)}
          </span>
          <FoodTagBadges food={item.food} />
          <span className="shrink-0 text-xs tabular-nums text-ink-muted">{t("quantityGrams", { value: displayGrams(item.quantityGrams) })}</span>
          <span className="ms-auto self-center sm:ms-0">
            <KitchenStar foodId={item.food.id} initial={item.food.in_kitchen} />
          </span>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto sm:shrink-0 sm:gap-3">
          <span className="me-auto text-sm font-medium tabular-nums text-ink">{t("caloriesValue", { value: displayCalories(macros.calories) })}</span>
          <button
            type="button"
            onClick={() => setAddingAlternative(true)}
            title={t("addAlternative")}
            className="inline-flex items-center min-h-10 gap-1 rounded-chip bg-accent/15 px-3 text-xs font-medium sm:min-h-0 sm:px-2 sm:py-1 text-accent-active hover:bg-accent/25"
          >
            <Repeat size={13} />
            {t("addAlternative")}
          </button>
          <button type="button" onClick={onRemove} className="-me-2 flex size-10 items-center justify-center text-ink-muted sm:me-0 sm:size-auto hover:text-danger" aria-label={t("removeItem")}>
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Pilot feedback 2, A5: the planned item's own warning, shown as soon as the food is in the row, saved or not. */}
      <div className="px-1 empty:hidden">
        <AllergenNotice check={checks[item.food.id]} nutrition={nutritionFor(item.food.id, item.quantityGrams)} compact />
        <PreferenceNote check={checks[item.food.id]} />
      </div>

      {item.alternatives.length > 0 && (
        <div className="ms-3 flex flex-col gap-1.5 rounded-field bg-canvas/40 p-1.5 sm:ms-6 sm:p-2">
          {item.alternatives.map((alt, index) => {
            const altMacros = itemMacros(alt);
            return (
              <div key={index} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded bg-card px-3 py-1.5">
                <div className="flex min-w-0 basis-full flex-wrap items-baseline gap-x-2 gap-y-1 sm:min-w-[7rem] sm:flex-1 sm:basis-0">
                  <span className="inline-flex shrink-0 items-center gap-1 self-center rounded-full bg-accent/15 px-2 py-0.5 text-xs font-bold text-accent-active">
                    {t("alternativeNumber", { number: index + 1 })}
                  </span>
                  <span className="min-w-0 max-w-full break-words text-sm font-medium sm:truncate text-ink" title={foodName(alt.food, locale)}>
                    {foodName(alt.food, locale)}
                  </span>
                  <FoodTagBadges food={alt.food} />
                  <span className="shrink-0 text-xs tabular-nums text-ink-muted">{t("quantityGrams", { value: displayGrams(alt.quantityGrams) })}</span>
                  {/* An alternative is a food the patient may be handed instead: it is checked like the item. */}
                  <div className="basis-full empty:hidden">
                    <AllergenNotice check={checks[alt.food.id]} nutrition={nutritionFor(alt.food.id, alt.quantityGrams)} compact />
                    <PreferenceNote check={checks[alt.food.id]} />
                  </div>
                </div>
                <div className="flex w-full items-center gap-2 sm:w-auto sm:shrink-0 sm:gap-3">
                  <span className="me-auto text-sm font-medium tabular-nums text-ink">{t("caloriesValue", { value: displayCalories(altMacros.calories) })}</span>
                  <button
                    type="button"
                    onClick={() => promoteAlternative(index)}
                    title={t("makeDefault")}
                    className="min-h-10 shrink-0 px-1 text-xs font-semibold text-primary hover:underline sm:min-h-0 sm:px-0"
                  >
                    {t("makeDefault")}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAlternative(index)}
                    className="-me-2 flex size-10 items-center justify-center text-ink-muted hover:text-danger sm:me-0 sm:size-auto"
                    aria-label={t("removeItem")}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {addingAlternative && (
        <div className="sm:ms-6">
          <FoodAutocomplete onSelect={addAlternative} onCancel={() => setAddingAlternative(false)} />
        </div>
      )}
    </div>
  );
}
