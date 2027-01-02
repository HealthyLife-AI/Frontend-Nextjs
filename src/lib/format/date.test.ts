import { strict as assert } from "node:assert";
import { test } from "node:test";
import { formatAxisDay, formatDateTime, formatListDateTime, formatShortDay } from "./date.ts";

const labels = { today: "Today", yesterday: "Yesterday" };
const now = new Date(2027, 0, 2, 12, 0);
const at = new Date(2026, 11, 5, 9, 5).toISOString();

test("an English date has the day before the month, as it is read in Britain and Europe", () => {
  assert.equal(formatShortDay("2026-12-05", "en"), "5 Dec");
  assert.equal(formatListDateTime(at, "en", labels, now), "5 Dec 2026 · 9:05 am");
  assert.equal(formatDateTime(at, "en"), "5 Dec 2026, 09:05");
});

test("an Arabic date is as it was", () => {
  assert.equal(formatShortDay("2026-12-05", "ar"), "5 ديسمبر");
  assert.match(formatListDateTime(at, "ar", labels, now), /^5 ديسمبر 2026 · 9:05 ص$/);
  assert.equal(formatDateTime(at, "ar").replace(/\u200f/g, ""), "05/12/2026، 9:05 ص");
});

test("a chart is drawn left to right, where an Arabic month would stand on the wrong side of its day", () => {
  assert.equal(formatAxisDay("2026-12-05", "en"), "5 Dec");
  assert.equal(formatAxisDay("2026-12-05", "ar"), "5/12");
});
