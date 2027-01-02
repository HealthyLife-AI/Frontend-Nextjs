import { test } from "node:test";
import assert from "node:assert/strict";
import { ENGLISH_FOODS } from "./englishFoods.ts";
import { FOOD_LIBRARY } from "./foodLibrary.ts";

test("the English strip names each food once, in two rows of the same length", () => {
  const names = ENGLISH_FOODS.map(({ name }) => name.toLowerCase());
  assert.equal(new Set(names).size, names.length);
  assert.equal(names.length % 2, 0);
  // The section's title runs "from porridge to prawns".
  assert.ok(names[0].includes("porridge") && names.some((name) => name.includes("prawns")));
});

test("every number in it can be traced: to a row of the USDA table, or to a dish of ours", () => {
  const ids = ENGLISH_FOODS.flatMap(({ fdcId }) => fdcId ?? []);
  assert.equal(new Set(ids).size, ids.length);
  for (const { name, kcal, fdcId } of ENGLISH_FOODS) {
    if (fdcId) assert.ok(Number.isInteger(kcal) && kcal > 0 && kcal <= 900, name);
    else assert.equal(FOOD_LIBRARY.find((dish) => dish.en.toLowerCase() === name.toLowerCase())?.kcal, kcal, name);
  }
});
