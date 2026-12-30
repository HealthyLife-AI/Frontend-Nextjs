import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";

import type { AdminNutritionist } from "@/lib/admin/api";
import { NutritionistCard, NutritionistRow } from "./NutritionistRows.tsx";

type Locale = "ar" | "en";
const messages = (locale: Locale) => JSON.parse(readFileSync(new URL(`../../messages/${locale}.json`, import.meta.url), "utf8"));
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

/** No session on record, so a time in the markup can only be the last recipe's. */
const nutritionist: AdminNutritionist = {
  id: 5, name: "د. ليلى حداد", email: "laila@example.test", phone: null, clinic_name: null, country: "PS",
  clients_count: 12, active_clients_count: 9, recipes_count: 4, last_recipe_at: daysAgo(3),
  last_active_at: null, activity: "none", is_demo: false, created_at: "2026-10-02T09:12:00+00:00",
};

/** The phone's card, then the table's row: the page holds both and shows the one that fits. */
const cardAndRow = (locale: Locale, of: Partial<AdminNutritionist>) =>
  [NutritionistCard, NutritionistRow].map((as) =>
    renderToStaticMarkup(
      createElement(
        NextIntlClientProvider,
        { locale, messages: messages(locale), timeZone: "Asia/Hebron" } as ComponentProps<typeof NextIntlClientProvider>,
        createElement(as, { nutritionist: { ...nutritionist, ...of }, countries: { PS: "فلسطين" }, locale, onCountry: () => {} })
      )
    )
  );
const read = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("a phone and a desk say how many recipes there are, and how long ago the last was added", () => {
  const [card, row] = cardAndRow("ar", {});
  assert.match(read(card), / 4 الوصفات قبل 3 أيام آخر وصفة /);
  assert.match(read(row), / 4 آخر وصفة قبل 3 أيام /);
  for (const html of [card, row]) assert.match(html, new RegExp(`<time dateTime="${nutritionist.last_recipe_at}" title="[^"]+"`));

  const [cardEn, rowEn] = cardAndRow("en", {});
  assert.match(read(cardEn), / 4 Recipes 3 days ago Last recipe /);
  assert.match(read(rowEn), / 4 Last recipe 3 days ago /);
});

test("no recipe added yet: a zero, said in words where there is room, and no time", () => {
  const [card, row] = cardAndRow("ar", { recipes_count: 0, last_recipe_at: null });
  assert.match(read(card), / 0 الوصفات — آخر وصفة /);
  assert.match(read(row), / 0 لا وصفات بعد /);
  assert.match(read(cardAndRow("en", { recipes_count: 0, last_recipe_at: null })[1]), / 0 None yet /);
  for (const html of [card, row]) assert.doesNotMatch(html, /<time/);
});

test("recipes archived since were still added: a zero, and when the last one was", () => {
  const [card, row] = cardAndRow("ar", { recipes_count: 0 });
  assert.match(read(card), / 0 الوصفات قبل 3 أيام آخر وصفة /);
  assert.match(read(row), / 0 آخر وصفة قبل 3 أيام /);
  assert.doesNotMatch(read(row), /لا وصفات بعد/);
});

test("an API that does not count recipes yet: a dash, never a zero", () => {
  const [card, row] = cardAndRow("ar", { recipes_count: undefined, last_recipe_at: undefined });
  assert.match(read(card), / — الوصفات — آخر وصفة /);
  for (const html of [card, row]) assert.doesNotMatch(read(html), / 0 |لا وصفات بعد/);
});
