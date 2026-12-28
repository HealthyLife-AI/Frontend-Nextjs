import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement, type ComponentProps, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";

import type { AdminPatient } from "@/lib/admin/api";
import { ActivityFilter } from "./ActivityFilter.tsx";
import { PatientTable } from "./PatientRows.tsx";

type Locale = "ar" | "en";
const messages = (locale: Locale) => JSON.parse(readFileSync(new URL(`../../messages/${locale}.json`, import.meta.url), "utf8"));
const show = (locale: Locale, element: ReactElement) =>
  renderToStaticMarkup(createElement(NextIntlClientProvider, { locale, messages: messages(locale), timeZone: "Asia/Hebron" } as ComponentProps<typeof NextIntlClientProvider>, element));

const twoHoursAgo = new Date(Date.now() - 2 * 3_600_000).toISOString();
const patient: AdminPatient = { id: 674, code: "PT-104", nutritionist: { id: 5, name: "د. ليلى حداد" }, last_active_at: twoHoursAgo, activity: "active", created_at: "2026-10-02T09:12:00+00:00" };
/** The phone's card, then the table's row: the page holds both and shows the one that fits. */
const cardAndRow = (locale: Locale, of: AdminPatient) => {
  const html = show(locale, createElement(PatientTable, { patients: [of] }));
  return [html.slice(html.indexOf("<li"), html.indexOf("</li>")), html.slice(html.indexOf("<tbody"), html.indexOf("</tbody>"))];
};

test("a phone and a desk say the same: the file number, the nutritionist, the state and how long ago", () => {
  for (const html of cardAndRow("ar", patient)) {
    assert.match(html, /PT-104/);
    assert.match(html, /د\. ليلى حداد/);
    assert.match(html, /نشط/);
    assert.match(html, new RegExp(`<time dateTime="${twoHoursAgo}" title="[^"]+"[^>]*>قبل ساعتين</time>`));
  }
  for (const html of cardAndRow("en", patient)) {
    assert.match(html, /Active/);
    assert.match(html, />2 hours ago<\/time>/);
  }
});

test("a patient who never came: the words, and no time", () => {
  for (const html of cardAndRow("ar", { ...patient, activity: "none", last_active_at: null })) {
    assert.match(html, /لا دخول مسجّل/);
    assert.doesNotMatch(html, /<time/);
  }
});

test("the filter over patients speaks of patients, and groups a large number", () => {
  const filter = (of: "patients" | "nutritionists") =>
    show("ar", createElement(ActivityFilter, { of, counts: { active: 1204, away: 3, stopped: 2, none: 1 }, days: { active: 7, away: 30 }, value: null, onChange: () => {} }));

  assert.match(filter("patients"), /عرض المرضى حسب النشاط/);
  assert.match(filter("patients"), /استعمل التطبيق خلال آخر 7 أيام/);
  assert.match(filter("patients"), />1,204</);
  assert.match(filter("nutritionists"), /عرض الأخصائيين حسب النشاط/);
  assert.match(filter("nutritionists"), /استعمل اللوحة خلال آخر 7 أيام/);
});
