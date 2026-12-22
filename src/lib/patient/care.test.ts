import { test } from "node:test";
import assert from "node:assert/strict";
import { appointmentIsSoon, clinicTime, openTasks, whatsappUrl } from "./care.ts";

test("times read as the clinic's own clock, whatever the phone's zone", () => {
  assert.deepEqual(clinicTime("2026-12-23T14:05:00+03:00"), { date: "2026-12-23", hour: 14, minute: 5 });
});

test("a WhatsApp link needs a number and keeps only its digits", () => {
  assert.equal(whatsappUrl("+970 59-912 3456"), "https://wa.me/970599123456");
  assert.equal(whatsappUrl(null), null);
  assert.equal(whatsappUrl("--"), null);
});

test("an appointment is announced from two days before", () => {
  const now = new Date("2026-12-22T10:00:00Z");
  assert.equal(appointmentIsSoon("2026-12-24T09:00:00+00:00", now), true);
  assert.equal(appointmentIsSoon("2026-12-25T09:00:00+00:00", now), false);
});

test("open tasks are those not ticked, across reviews", () => {
  assert.equal(openTasks([{ tasks: [{ done_at: null }, { done_at: "x" }] }, { tasks: [{ done_at: null }] }]), 2);
});
