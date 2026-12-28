import { test } from "node:test";
import assert from "node:assert/strict";

import { dayArc, partOfDay } from "./day.ts";

const zone = "Asia/Hebron"; // UTC+2 in winter
const at = (time: string, day = 28) => new Date(`2026-12-${day}T${time}:00+02:00`);
const booked = (id: number, time: string, day = 28, minutes = 30, status = "booked") => {
  const start = at(time, day);
  return { id, starts_at: start.toISOString(), ends_at: new Date(start.getTime() + minutes * 60_000).toISOString(), status };
};
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 0.001, `${actual} is not ${expected}`);

test("the sun rises at 8, is highest at 2 and sets at 8", () => {
  assert.equal(dayArc({ now: at("08:00"), zone, appointments: [] }).at, 0);
  assert.equal(dayArc({ now: at("14:00"), zone, appointments: [] }).at, 0.5);
  assert.equal(dayArc({ now: at("20:00"), zone, appointments: [] }).at, 1);
  // An early riser finds the sun waiting at the horizon, not the moon.
  assert.deepEqual([dayArc({ now: at("06:10"), zone, appointments: [] }).at, dayArc({ now: at("06:10"), zone, appointments: [] }).night], [0, false]);
});

test("each of today's appointments has its place and its state; a cancelled one has none", () => {
  const arc = dayArc({
    now: at("11:15"),
    zone,
    appointments: [booked(4, "17:00"), booked(1, "09:30"), booked(2, "11:00"), booked(3, "14:00"), booked(5, "12:00", 28, 30, "cancelled"), booked(6, "10:00", 29), booked(7, "10:00", 28, 30, "completed")],
  });

  assert.deepEqual(arc.dots.map((d) => [d.id, d.state]), [[1, "done"], [7, "done"], [2, "next"], [3, "later"], [4, "later"]]);
  near(arc.dots[3].at, 0.5);
  assert.equal(arc.today, 5);
  assert.deepEqual(arc.leftToday.map((a) => a.id), [2, 3, 4], "the one under way still counts as next");
  assert.equal(arc.next?.id, 2);
});

test("a day that starts early or ends late widens the arc to the hour", () => {
  const arc = dayArc({ now: at("20:30"), zone, appointments: [booked(1, "07:15"), booked(2, "21:00")] });

  assert.equal(arc.night, false);
  near(arc.dots[0].at, 0.25 / 15); // 7:00 to 22:00
  near(arc.at, 13.5 / 15);
  assert.deepEqual(arc.ticks.map((t) => t.hour), [8, 12, 16, 20]);
});

test("after the day the moon takes the path until dawn, and the next appointment is tomorrow's", () => {
  const late = dayArc({ now: at("23:00"), zone, appointments: [booked(1, "09:00"), booked(2, "10:00", 29)] });
  assert.equal(late.night, true);
  near(late.at, 3 / 9);
  assert.deepEqual(late.dots, []);
  assert.deepEqual(late.ticks.map((t) => t.hour), [20, 0, 4]);
  assert.deepEqual([late.today, late.leftToday.length, late.next?.id], [1, 0, 2]);

  // Past midnight "today" is the new day, and the moon carries on from where it was.
  const small = dayArc({ now: at("02:00", 29), zone, appointments: [booked(1, "09:00"), booked(2, "10:00", 29)] });
  near(small.at, 6 / 9);
  assert.deepEqual([small.night, small.today, small.leftToday.length], [true, 1, 1]);
});

test("the day is the clinic's, not the reader's", () => {
  // 23:30 in London on the 28th is already the 29th in Riyadh.
  const now = new Date("2026-12-28T23:30:00Z");
  const appointments = [{ id: 1, starts_at: "2026-12-29T07:00:00Z", ends_at: "2026-12-29T07:30:00Z", status: "booked" }];
  assert.equal(dayArc({ now, zone: "Asia/Riyadh", appointments }).today, 1);
  assert.equal(dayArc({ now, zone: "Europe/London", appointments }).today, 0);
});

test("the greeting follows the clock", () => {
  assert.deepEqual([3, 4, 11, 12, 16, 17, 23].map(partOfDay), ["evening", "morning", "morning", "afternoon", "afternoon", "evening", "evening"]);
});
