import { test } from "node:test";
import assert from "node:assert/strict";
import { shoppingList } from "./shopping.ts";

const food = (id: number, shopping_section?: string) => ({ id, shopping_section });
const item = (f: ReturnType<typeof food>, quantity_grams: number, alternatives: { food: ReturnType<typeof food> }[] = []) => ({ food: f, quantity_grams, alternatives });
const rice = food(1, "grains_starches");
const bulgur = food(2, "grains_starches");
const tomato = food(3, "produce");

const plan = {
  meals: [
    { day_index: null, items: [item(rice, 100, [{ food: bulgur }])] },
    { day_index: 0, items: [item(rice, 50), item(tomato, 200)] },
    { day_index: 3, items: [item(food(4, "from-a-newer-server"), 30)] },
  ],
};

test("a week buys daily meals seven times and a day's own meals once, grouped in aisle order", () => {
  const list = shoppingList(plan, null);
  assert.deepEqual(list.map((s) => s.key), ["produce", "grains_starches", "other"]);
  assert.equal(list[1].items[0].grams, 750);
  assert.deepEqual(list[1].items[0].alternatives.map((f) => f.id), [2]);
});

test("one day buys the daily meals and that weekday's own", () => {
  const monday = shoppingList(plan, 0);
  assert.equal(monday.flatMap((s) => s.items).find((i) => i.food.id === 1)?.grams, 150);
  assert.deepEqual(shoppingList(plan, 1).map((s) => s.key), ["grains_starches"]);
});
