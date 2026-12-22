import { test } from "node:test";
import assert from "node:assert/strict";

import { dayIndexOf, isoDate, loggedItemIds, mealIsLogged, mealsForDay, nextMeal } from "./today.ts";

const item = (id: number, alternatives: { id: number }[] = []) => ({ id, alternatives });
const plan = {
  meals: [
    { id: 1, name: "breakfast", day_index: null, items: [item(10, [item(11)])] },
    { id: 2, name: "lunch", day_index: 0, items: [item(20)] },
    { id: 3, name: "lunch", day_index: 4, items: [item(30)] },
    { id: 4, name: "dinner", day_index: null, items: [item(40)] },
  ],
};

test("Monday is day 0 and Sunday day 6, as the plan stores them", () => {
  assert.equal(dayIndexOf(new Date(2026, 11, 21)), 0);
  assert.equal(dayIndexOf(new Date(2026, 11, 20)), 6);
});

test("today's meals are the everyday ones plus the ones for this weekday, in plan order", () => {
  assert.deepEqual(mealsForDay(plan, new Date(2026, 11, 21)).map((m) => m.id), [1, 2, 4]);
  assert.deepEqual(mealsForDay(plan, new Date(2026, 11, 25)).map((m) => m.id), [1, 3, 4]);
  assert.deepEqual(mealsForDay(plan, new Date(2026, 11, 22)).map((m) => m.id), [1, 4]);
});

test("a meal counts as logged when its item or one of its alternatives was logged", () => {
  const ids = loggedItemIds([{ meal_item_id: 11 }, { meal_item_id: null }, { meal_item_id: 40 }]);
  assert.equal(mealIsLogged(plan.meals[0], ids), true);
  assert.equal(mealIsLogged(plan.meals[3], ids), true);
  assert.equal(mealIsLogged(plan.meals[1], ids), false);
});

test("the day is the device's local date, not UTC", () => {
  assert.equal(isoDate(new Date(2026, 0, 5, 23, 30)), "2026-01-05");
});

const named = (id: number, name: string) => ({ id, name, day_index: null, items: [item(id * 10)] });
const at = (hour: number) => new Date(2026, 11, 22, hour);

test("the next meal is the one that fits the hour, not a breakfast missed this morning", () => {
  const meals = [named(1, "breakfast"), named(2, "snack"), named(3, "lunch"), named(4, "dinner")];
  assert.equal(nextMeal(meals, new Set(), at(8))?.id, 1);
  assert.equal(nextMeal(meals, new Set([10]), at(9))?.id, 2);
  assert.equal(nextMeal(meals, new Set(), at(14))?.id, 3);
  assert.equal(nextMeal(meals, new Set([30]), at(14))?.id, 4);
});

test("late in the day a missed meal is still offered, and nothing once all are logged", () => {
  const meals = [named(1, "breakfast"), named(4, "dinner")];
  assert.equal(nextMeal(meals, new Set([40]), at(22))?.id, 1);
  assert.equal(nextMeal(meals, new Set([10, 40]), at(22)), null);
});
