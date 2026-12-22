"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { FoodAutocomplete } from "@/components/mealPlans/FoodAutocomplete";
import type { Recipe, RecipeInput } from "@/lib/recipes/api";

type Line = { food_id: number; name: string; quantity_g: number; note: string };

/**
 * Recipe editor: a name, servings, an optional cooked weight (without it the recipe is logged in servings only),
 * ingredients picked with the plan designer's food search, and steps one per line. The values and allergens are
 * computed by the server, so none are typed here.
 */
export function RecipeForm({
  recipe,
  onCancel,
  onSubmit,
}: {
  recipe: Recipe | null;
  onCancel: () => void;
  onSubmit: (payload: RecipeInput) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const t = useTranslations("recipes");
  const locale = useLocale();
  const [name, setName] = useState(recipe?.name ?? "");
  const [servings, setServings] = useState(String(recipe?.servings ?? 2));
  const [cooked, setCooked] = useState(recipe?.cooked_weight_g ? String(recipe.cooked_weight_g) : "");
  const [steps, setSteps] = useState((recipe?.instructions ?? []).join("\n"));
  const [lines, setLines] = useState<Line[]>(
    (recipe?.ingredients ?? []).map((i) => ({
      food_id: i.food_id,
      name: (locale === "ar" ? i.name_ar ?? i.name_en : i.name_en ?? i.name_ar) ?? "",
      quantity_g: i.quantity_g,
      note: i.note ?? "",
    }))
  );
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSave = name.trim() !== "" && lines.length > 0 && Number(servings) >= 1;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await onSubmit({
      name: name.trim(),
      servings: Math.round(Number(servings)),
      cooked_weight_g: cooked.trim() === "" ? null : Number(cooked),
      instructions: steps.split("\n").map((s) => s.trim()).filter(Boolean),
      ingredients: lines.map((l) => ({ food_id: l.food_id, quantity_g: l.quantity_g, note: l.note.trim() || null })),
    });
    setBusy(false);
    if (!result.ok) setError(result.error);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TextField label={t("name")} value={name} onChange={(e) => setName(e.target.value)} maxLength={150} required />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("servings")} type="number" min={1} max={50} value={servings} onChange={(e) => setServings(e.target.value)} required />
        <TextField label={t("cookedWeight")} hint={t("cookedWeightHint")} type="number" min={1} step="any" value={cooked} onChange={(e) => setCooked(e.target.value)} />
      </div>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-ink">{t("ingredients")}</h3>
        {lines.length === 0 && <p className="text-sm text-ink-muted">{t("ingredientsEmpty")}</p>}
        {lines.map((l, i) => (
          <div key={`${l.food_id}-${i}`} className="grid grid-cols-[1fr_6rem_auto] items-center gap-2 rounded-field border border-border px-3 py-2 sm:grid-cols-[1fr_6rem_10rem_auto]">
            <span className="text-sm font-semibold text-ink">{l.name}</span>
            <input
              aria-label={t("grams")}
              type="number"
              min={0.1}
              step="any"
              value={l.quantity_g}
              onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, quantity_g: Number(e.target.value) } : x)))}
              className="h-10 rounded-field border border-border bg-canvas/60 px-2 text-sm text-ink"
            />
            <input
              aria-label={t("note")}
              placeholder={t("note")}
              value={l.note}
              maxLength={120}
              onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))}
              className="order-last col-span-full h-10 min-w-0 rounded-field border border-border bg-canvas/60 px-2 text-sm text-ink sm:order-none sm:col-span-1"
            />
            <button type="button" aria-label={t("removeIngredient")} onClick={() => setLines(lines.filter((_, j) => j !== i))} className="rounded-full p-2 text-ink-muted hover:bg-canvas hover:text-danger">
              <Trash2 size={18} strokeWidth={1.75} />
            </button>
          </div>
        ))}
        {picking ? (
          <FoodAutocomplete
            onCancel={() => setPicking(false)}
            onSelect={(food, grams) => {
              setLines([...lines, { food_id: food.id, name: (locale === "ar" ? food.name_ar ?? food.name_en : food.name_en ?? food.name_ar) ?? "", quantity_g: grams, note: "" }]);
              setPicking(false);
            }}
          />
        ) : (
          <Button type="button" variant="secondary" onClick={() => setPicking(true)}>
            <Plus size={18} strokeWidth={2} />
            {t("addIngredient")}
          </Button>
        )}
      </section>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-ink">{t("steps")}</span>
        <textarea
          rows={5}
          value={steps}
          onChange={(e) => setSteps(e.target.value)}
          placeholder={t("stepsHint")}
          className="rounded-field border border-border bg-canvas/60 px-3.5 py-3 text-sm text-ink outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
        />
      </label>

      {recipe !== null && <p className="rounded-field bg-status-attention-bg px-3.5 py-2.5 text-sm text-status-attention-ink">{t("versionNote")}</p>}
      {error !== null && (
        <p role="alert" className="rounded-field bg-status-late-bg px-3.5 py-2.5 text-sm text-status-late-ink">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={!canSave || busy}>
          {t("save")}
        </Button>
      </div>
    </form>
  );
}
