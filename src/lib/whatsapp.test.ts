import { test } from "node:test";
import assert from "node:assert/strict";

import { alertFollowUpHref, alertFollowUpText } from "./whatsapp.ts";

test("every follow-up alert type has an Arabic message that greets the patient by first name", () => {
  for (const type of ["no_log", "calories_exceeded", "measurement_overdue", "milestone"] as const) {
    const text = alertFollowUpText(type, "سارة أحمد");
    assert.ok(text, type);
    assert.match(text, /^مرحبًا سارة/);
    assert.match(text, /[\u0600-\u06FF]/);
  }
});

test("types that are not a follow-up have no message", () => {
  for (const type of ["quick_request", "checkin_flag", "report_uploaded"] as const) {
    assert.equal(alertFollowUpText(type, "سارة"), null);
  }
});

test("no link without a phone, and a direct wa.me link with one", () => {
  assert.equal(alertFollowUpHref("no_log", "سارة", null), null);
  assert.equal(alertFollowUpHref("no_log", "سارة", ""), null);
  assert.equal(alertFollowUpHref("quick_request", "سارة", "+970599000111"), null);
  assert.match(alertFollowUpHref("no_log", "سارة", "+970599000111") ?? "", /^https:\/\/wa\.me\/970599000111\?text=/);
});
