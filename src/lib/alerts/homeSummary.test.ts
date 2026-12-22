import { test } from "node:test";
import assert from "node:assert/strict";

import { homeSummary } from "./homeSummary.ts";

test("the hero counts are the real totals, not the length of the short lists below it", () => {
  // The reported bug: 21 unread alerts, five shown, and the hero said "5".
  const summary = homeSummary({ unreadAlerts: 21, overview: { declining: 3, stopped_logging: 17 } });
  assert.deepEqual(summary, { attention: 20, alerts: 21, allClear: false });
});

test("nothing is claimed while a number is still loading", () => {
  assert.deepEqual(homeSummary({ unreadAlerts: null, overview: { declining: 0, stopped_logging: 0 } }), { attention: 0, alerts: null, allClear: false });
  assert.deepEqual(homeSummary({ unreadAlerts: 0, overview: null }), { attention: null, alerts: 0, allClear: false });
});

test("all clear needs both counts at zero", () => {
  assert.equal(homeSummary({ unreadAlerts: 0, overview: { declining: 0, stopped_logging: 0 } }).allClear, true);
  assert.equal(homeSummary({ unreadAlerts: 1, overview: { declining: 0, stopped_logging: 0 } }).allClear, false);
});
