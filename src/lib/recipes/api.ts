import { type Fetcher, parseJson } from "@/lib/api";

export type RecipeIngredient = {
  id: number;
  food_id: number;
  name_ar: string | null;
  name_en: string | null;
  quantity_g: number;
  note: string | null;
  calories: number;
  /** null = this ingredient's allergens are unknown. */
  allergens: string[] | null;
};

export type RecipeNutrition = {
  per_100g: { calories: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number | null };
  per_serving: { calories: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number | null };
  /** null = unverified: at least one ingredient's allergens are unknown. */
  allergens: string[] | null;
  unverified: boolean;
};

export type Recipe = {
  id: number;
  food_id: number;
  name: string;
  servings: number;
  cooked_weight_g: number | null;
  /** false = no cooked weight: the recipe is logged in servings only. */
  grams_loggable: boolean;
  instructions: string[];
  tags: string[];
  version: number;
  archived: boolean;
  has_photo?: boolean;
  ingredients: RecipeIngredient[];
  nutrition: RecipeNutrition;
};

export type RecipeInput = {
  name: string;
  servings: number;
  cooked_weight_g: number | null;
  instructions: string[];
  ingredients: { food_id: number; quantity_g: number; note: string | null }[];
};

export type RecipePage = { data: Recipe[]; meta: { current_page: number; last_page: number; total: number } };

const json = { "Content-Type": "application/json" };

export function listRecipes(fetcher: Fetcher, archived = false, page = 1) {
  return fetcher(`/recipes?page=${page}${archived ? "&archived=1" : ""}`).then((res) => parseJson<RecipePage>(res));
}

export function saveRecipe(fetcher: Fetcher, payload: RecipeInput, id?: number) {
  return fetcher(id ? `/recipes/${id}` : "/recipes", { method: id ? "PUT" : "POST", headers: json, body: JSON.stringify(payload) }).then((res) => parseJson<Recipe>(res));
}

export function archiveRecipe(fetcher: Fetcher, id: number) {
  return fetcher(`/recipes/${id}`, { method: "DELETE" }).then((res) => (res.ok ? { ok: true as const } : { ok: false as const }));
}

/** Moves the plans that use an older version onto this one; `needs_review` lists plans where the edit added an unacknowledged allergen conflict. */
export function updateRecipePlans(fetcher: Fetcher, id: number) {
  return fetcher(`/recipes/${id}/update-plans`, { method: "POST" }).then((res) =>
    parseJson<{ updated: number; needs_review: { meal_plan_id: number; subscriber_id: number | null }[] }>(res)
  );
}
