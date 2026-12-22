import type { Food } from "@/lib/clients/types";
import type { Macros, MealName } from "@/lib/mealPlans/types";

/** `items[].recipe` on the patient's plan (RecipeSummaryResource). */
export type PlanRecipe = {
  id: number;
  name: string;
  servings: number;
  grams_loggable: boolean;
  instructions: string[];
  photo_url: string | null;
  ingredients: { name_ar: string | null; name_en: string | null; quantity_g: number; note: string | null }[];
};

export type PatientMealItem = {
  id: number;
  food: Food;
  quantity_grams: number;
  macros: Macros;
  alternatives: PatientMealItem[];
  recipe?: PlanRecipe | null;
};

export type PatientMeal = { id: number; name: MealName; day_index: number | null; macros: Macros; items: PatientMealItem[] };

/** `GET /me/meal-plan`: the patient's active plan. */
export type PatientPlan = { id: number; patient_instructions?: string | null; meals: PatientMeal[] };

/** A food as the patient's search returns it. */
export type PatientFood = Food & { grams_loggable?: boolean | null; serving_g?: number | null };

export type PatientMealLog = {
  id: number;
  food: PatientFood;
  meal_item_id: number | null;
  meal_type: MealName | null;
  quantity_grams: number;
  macros: Macros;
  is_on_plan: boolean;
  logged_at: string;
  /** After this the server refuses a change or removal (BR-15). */
  editable_until: string;
};

export type ConsentState = { required: boolean; current_version: string; policy_url: string | null };
