import { strict as assert } from "node:assert";
import { test } from "node:test";
import { formatAgo } from "./ago.ts";

const now = new Date(2026, 11, 28, 8, 0);
const ago = (date: Date, locale = "ar") => formatAgo(date.toISOString(), locale, now);

test("minutes and hours on the same day", () => {
  assert.equal(ago(now), "الآن");
  assert.equal(ago(new Date(2026, 11, 28, 7, 35)), "قبل 25 دقيقة");
  assert.equal(ago(new Date(2026, 11, 28, 6, 0)), "قبل ساعتين");
  assert.equal(ago(new Date(2026, 11, 27, 12, 0)), "قبل 20 ساعة");
  assert.equal(ago(new Date(2026, 11, 28, 5, 0), "en"), "3 hours ago");
});

test("after a day it counts calendar days, not blocks of 24 hours", () => {
  assert.equal(ago(new Date(2026, 11, 27, 7, 0)), "أمس");
  // 47 hours: one whole day has passed, but it was the day before yesterday.
  assert.equal(ago(new Date(2026, 11, 26, 9, 0)), "أول أمس");
  assert.equal(ago(new Date(2026, 11, 16, 9, 0)), "قبل 12 يومًا");
  assert.equal(ago(new Date(2026, 11, 26, 9, 0), "en"), "2 days ago");
});

test("long ago is said in months, then years", () => {
  assert.equal(ago(new Date(2026, 10, 13, 9, 0)), "قبل 45 يومًا");
  assert.equal(ago(new Date(2026, 9, 28, 9, 0)), "قبل شهرين");
  assert.equal(ago(new Date(2026, 8, 28, 9, 0), "en"), "3 months ago");
  assert.equal(ago(new Date(2025, 10, 28, 9, 0), "en"), "1 year ago");
});

test("a clock a little ahead reads as now, and no date reads as nothing", () => {
  assert.equal(ago(new Date(2026, 11, 28, 8, 3), "en"), "now");
  assert.equal(formatAgo("not a date", "ar", now), "");
});
