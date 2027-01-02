import { test } from "node:test";
import assert from "node:assert/strict";

import { alertFollowUpHref, alertFollowUpText } from "./whatsapp.ts";

test("every follow-up alert type has an Arabic message that greets the patient by first name", () => {
  for (const type of ["no_log", "calories_exceeded", "measurement_overdue", "milestone"] as const) {
    const text = alertFollowUpText(type, "سارة أحمد", "ar");
    assert.ok(text, type);
    assert.match(text, /^مرحبًا سارة/);
    assert.match(text, /[\u0600-\u06FF]/);
  }
});

test("types that are not a follow-up have no message", () => {
  for (const type of ["quick_request", "checkin_flag", "report_uploaded"] as const) {
    assert.equal(alertFollowUpText(type, "سارة", "ar"), null);
  }
});

test("no link without a phone, and a direct wa.me link with one", () => {
  assert.equal(alertFollowUpHref("no_log", "سارة", null, "ar"), null);
  assert.equal(alertFollowUpHref("no_log", "سارة", "", "ar"), null);
  assert.equal(alertFollowUpHref("quick_request", "سارة", "+970599000111", "ar"), null);
  assert.match(alertFollowUpHref("no_log", "سارة", "+970599000111", "ar") ?? "", /^https:\/\/wa\.me\/970599000111\?text=/);
});

test("an English dashboard writes to its patients in English", () => {
  for (const type of ["no_log", "calories_exceeded", "measurement_overdue", "milestone"] as const) {
    const text = alertFollowUpText(type, "Emma Clarke", "en");
    assert.match(text ?? "", /^Hello Emma, [a-zI]/, type);
    assert.doesNotMatch(text ?? "", /[\u0600-\u06FF]/, type);
  }
  assert.match(alertFollowUpText("no_log", " ", "en") ?? "", /^Hello, I /);
});

test("a patient whose name is written in Arabic is written to in Arabic, whatever the dashboard's language", () => {
  assert.match(alertFollowUpText("no_log", "سارة أحمد", "en") ?? "", /^مرحبًا سارة، /);
  assert.match(alertFollowUpText("no_log", "Emma Clarke", "ar") ?? "", /^مرحبًا Emma، /);
});
