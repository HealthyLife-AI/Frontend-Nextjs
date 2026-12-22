import { test } from "node:test";
import assert from "node:assert/strict";
import { foodLogPayload, mealAtHour, recentFoods } from "./logFood.ts";

const bread = { id: 1, is_recipe: false, grams_loggable: true };
const soup = { id: 2, is_recipe: true, grams_loggable: false };

test("a plain food is logged in grams, a recipe with no cooked weight in servings", () => {
  assert.deepEqual(foodLogPayload(bread, 80, "snack", "k"), { food_id: 1, meal_type: "snack", idempotency_key: "k", quantity_grams: 80 });
  assert.deepEqual(foodLogPayload(soup, 1.5, "lunch", "k"), { food_id: 2, meal_type: "lunch", idempotency_key: "k", servings: 1.5 });
});

test("the meal is guessed from the hour", () => {
  assert.deepEqual([7, 12, 14, 17, 21, 1].map(mealAtHour), ["breakfast", "snack", "lunch", "snack", "dinner", "snack"]);
});

test("recent foods list each food once, newest first, off-plan entries only", () => {
  const log = (food: { id: number }, is_on_plan = false) => ({ food, is_on_plan });
  assert.deepEqual(recentFoods([log(soup), log(bread), log(soup), log({ id: 9 }, true)], 5).map((f) => f.id), [2, 1]);
});
