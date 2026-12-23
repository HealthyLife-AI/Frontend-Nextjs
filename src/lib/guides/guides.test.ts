import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FOOD_LIBRARY } from "../../components/home/foodLibrary.ts";
import sitemap from "../../app/sitemap.ts";
import { DISH_GROUPS } from "./arabicDishes.ts";
import { GUIDES, type GuideSection } from "./guides.ts";

const messages = Object.fromEntries(["ar", "en"].map((l) => [l, JSON.parse(readFileSync(new URL(`../../messages/${l}.json`, import.meta.url), "utf8")).guides]));
const dishes = DISH_GROUPS.flatMap((group) => group.dishes);

test("each guide is in the sitemap in both languages", () => {
  const urls = sitemap().map((entry) => entry.url);
  for (const { slug } of GUIDES) for (const locale of ["ar", "en"]) assert.ok(urls.includes(`https://healthylifecoach.app/${locale}/${slug}`), slug);
});

test("each guide says the same things in both languages, with a description that fits a result", () => {
  for (const { key } of GUIDES) {
    const shape = (l: string) => messages[l][key].sections.map((s: GuideSection) => [Boolean(s.body), s.items?.length ?? 0, Boolean(s.ordered)]);
    assert.deepEqual(shape("ar"), shape("en"), key);
    assert.equal(messages.ar[key].faq.length, messages.en[key].faq.length, key);
    for (const l of ["ar", "en"]) assert.ok(messages[l][key].metaDescription.length <= 180, `${l} ${key}`);
  }
});

test("the calorie table holds every dish once, with the homepage's numbers", () => {
  assert.equal(dishes.length, 58);
  assert.equal(new Set(dishes.map((dish) => dish.ar)).size, 58);
  for (const { ar, kcal } of FOOD_LIBRARY) assert.equal(dishes.find((dish) => dish.ar === ar)?.kcal, kcal, ar);
});

test("the numbers in the questions are the table's", () => {
  const kcal = (name: string) => dishes.find((dish) => dish.ar === name)!.kcal;
  const answers = messages.ar.calories.faq.map((item: { a: string }) => item.a);
  ["منسف", "كبسة دجاج", "مقلوبة دجاج", "كنافة"].forEach((name, i) => assert.ok(answers[i].includes(String(kcal(name))), name));
  assert.ok(answers[0].includes(String(kcal("منسف") * 3)) && answers[1].includes(String(Math.round(kcal("كبسة دجاج") * 2.5))) && answers[2].includes(String(kcal("مقلوبة دجاج") * 3)));
});
