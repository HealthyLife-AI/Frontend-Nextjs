import { test } from "node:test";
import assert from "node:assert/strict";

import { chosenItems, mealLogPayloads } from "./logMeal.ts";

const meal = {
  items: [
    { id: 10, food: { id: 1 }, quantity_grams: 120, alternatives: [{ id: 11, food: { id: 2 }, quantity_grams: 90, alternatives: [] }] },
    { id: 20, food: { id: 3 }, quantity_grams: 200, alternatives: [] },
  ],
};

test("with no swap, each planned item is the choice", () => {
  assert.deepEqual(chosenItems(meal, {}).map((i) => i.id), [10, 20]);
});

test("a swap picks the alternative, an out-of-range pick falls back to the plan", () => {
  assert.deepEqual(chosenItems(meal, { 10: 1 }).map((i) => i.id), [11, 20]);
  assert.deepEqual(chosenItems(meal, { 10: 5 }).map((i) => i.id), [10, 20]);
});

test("one log per chosen item, on-plan, with its own food and planned grams and a fresh key each", () => {
  let n = 0;
  const payloads = mealLogPayloads(chosenItems(meal, { 10: 1 }), () => `key-${++n}`);
  assert.deepEqual(payloads, [
    { food_id: 2, meal_item_id: 11, quantity_grams: 90, idempotency_key: "key-1" },
    { food_id: 3, meal_item_id: 20, quantity_grams: 200, idempotency_key: "key-2" },
  ]);
});
