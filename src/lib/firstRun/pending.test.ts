import { test } from "node:test";
import assert from "node:assert/strict";

import { adherenceDisplay, showProfileBanner } from "./pending.ts";

test("a patient who has not signed in yet is awaiting first login, not 'stopped logging'", () => {
  assert.equal(adherenceDisplay("pending", "stopped_logging"), "awaiting_first_login");
  assert.equal(adherenceDisplay("pending", null), "awaiting_first_login");
});

test("an active patient keeps the adherence direction", () => {
  assert.equal(adherenceDisplay("active", "stopped_logging"), "stopped_logging");
  assert.equal(adherenceDisplay("active", "stable"), "stable");
  assert.equal(adherenceDisplay("active", null), null);
});

test("the profile banner waits for the first patient", () => {
  assert.equal(showProfileBanner(null), false);
  assert.equal(showProfileBanner({ total: 0, archived: 0 }), false);
  assert.equal(showProfileBanner({ total: 1, archived: 0 }), true);
  assert.equal(showProfileBanner({ total: 0, archived: 2 }), true);
});
