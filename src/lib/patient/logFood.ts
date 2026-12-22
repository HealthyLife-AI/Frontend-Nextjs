/**
 * Logging something that is not in the plan. No imports, so `npm test` runs
 * it as is.
 */

type FoodLike = { id: number; is_recipe?: boolean | null; grams_loggable?: boolean | null };
type Meal = "breakfast" | "snack" | "lunch" | "dinner";

/** A recipe with no cooked weight cannot be weighed on the plate, so it is counted in servings. */
export function inServings(food: FoodLike): boolean {
  return food.is_recipe === true && food.grams_loggable === false;
}

export type FoodLogPayload = { food_id: number; meal_type: Meal; idempotency_key: string; quantity_grams?: number; servings?: number };

export function foodLogPayload(food: FoodLike, amount: number, meal: Meal, key: string): FoodLogPayload {
  return { food_id: food.id, meal_type: meal, idempotency_key: key, ...(inServings(food) ? { servings: amount } : { quantity_grams: amount }) };
}

/** A first guess the patient can change with one tap. */
export function mealAtHour(hour: number): Meal {
  if (hour >= 5 && hour < 11) return "breakfast";
  if (hour >= 13 && hour < 17) return "lunch";
  if (hour >= 19) return "dinner";

  return "snack";
}

export function recentFoods<F extends { id: number }>(logs: { food: F; is_on_plan: boolean }[], max: number): F[] {
  const foods = new Map<number, F>();
  for (const { food, is_on_plan } of logs) if (!is_on_plan && !foods.has(food.id)) foods.set(food.id, food);

  return [...foods.values()].slice(0, max);
}
