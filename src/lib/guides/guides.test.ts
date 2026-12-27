import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { FOOD_LIBRARY } from "../../components/home/foodLibrary.ts";
import sitemap from "../../app/sitemap.ts";
import { VIDEOS } from "../howItWorks/media.ts";
import { DISH_GROUPS } from "./arabicDishes.ts";
import { guideFile, GUIDES, type GuideSection } from "./guides.ts";

const all = Object.fromEntries(["ar", "en"].map((l) => [l, JSON.parse(readFileSync(new URL(`../../messages/${l}.json`, import.meta.url), "utf8"))]));
const messages = { ar: all.ar.guides, en: all.en.guides } as Record<string, typeof all.ar.guides>;
const dishes = DISH_GROUPS.flatMap((group) => group.dishes);

/** The same keys and list lengths, whatever the words. */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)]));
  return typeof value;
}

test("each guide is in the sitemap in both languages, with the day it last changed", () => {
  const entries = new Map(sitemap().map((entry) => [entry.url, entry.lastModified]));
  for (const { slug, updated } of GUIDES) for (const locale of ["ar", "en"]) assert.equal(entries.get(`https://healthylifecoach.app/${locale}/${slug}`), updated, slug);
});

test("each guide says the same things in both languages, with a description that fits a result", () => {
  for (const { key } of GUIDES) {
    assert.deepEqual(shape(messages.ar[key].sections), shape(messages.en[key].sections), key);
    assert.deepEqual(shape(messages.ar[key].form), shape(messages.en[key].form), key);
    assert.equal(messages.ar[key].faq.length, messages.en[key].faq.length, key);
    for (const l of ["ar", "en"]) assert.ok(messages[l][key].metaDescription.length <= 180, `${l} ${key}`);
  }
  assert.deepEqual(shape(all.ar.about), shape(all.en.about));
});

test("what a guide shows is there: its video, its picture, its PDF and its link preview, in both languages", () => {
  for (const guide of GUIDES) {
    if (guide.video) assert.ok(VIDEOS.some(({ id, src }) => id === guide.video && src), guide.slug);
    assert.equal(existsSync(`public/guides/${guide.slug}.webp`), Boolean(guide.picture), guide.slug);
    assert.equal(messages.ar[guide.key].sections.filter((section: GuideSection) => section.picture).length, guide.picture ? 1 : 0, guide.slug);
    for (const locale of ["ar", "en"]) {
      assert.ok(statSync(`public/og/${guide.slug}-${locale}.jpg`).size < 300_000, guide.slug);
      if (guide.file) assert.ok(statSync(`public${guideFile(guide, locale)}`).size < 600_000, guide.slug);
    }
  }
});

test("the calorie table holds every dish once, with the homepage's numbers", () => {
  assert.equal(dishes.length, 58);
  assert.equal(new Set(dishes.map((dish) => dish.ar)).size, 58);
  for (const { ar, kcal } of FOOD_LIBRARY) assert.equal(dishes.find((dish) => dish.ar === ar)?.kcal, kcal, ar);
});

test("the numbers in the questions are the table's, per 100 g and for the portion", () => {
  const asked: [dish: string, grams?: number][] = [["منسف", 300], ["كبسة دجاج", 250], ["مقلوبة دجاج", 300], ["مسخن دجاج", 300], ["كشري مصري", 350], ["ملوخية بدجاج", 250], ["كنافة"], ["تمر", 7]];
  assert.equal(messages.ar.calories.faq.length, asked.length);
  asked.forEach(([name, grams], i) => {
    const { kcal } = dishes.find((dish) => dish.ar === name)!;
    for (const l of ["ar", "en"]) {
      const numbers = messages[l].calories.faq[i].a.match(/\d+/g).map(Number);
      assert.deepEqual(numbers, grams ? [kcal, 100, Math.round((kcal * grams) / 100), grams] : [kcal, 100], `${l} ${name}`);
    }
  });
});
