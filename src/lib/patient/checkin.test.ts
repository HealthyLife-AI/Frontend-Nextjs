import { test } from "node:test";
import assert from "node:assert/strict";
import { toggleOption } from "./checkin.ts";

test("options toggle, stop at the limit, and \"none\" stands alone", () => {
  assert.deepEqual(toggleOption([], "time", 2), ["time"]);
  assert.deepEqual(toggleOption(["time"], "time", 2), []);
  assert.deepEqual(toggleOption(["time", "budget"], "mood", 2), ["time", "budget"]);
  assert.deepEqual(toggleOption(["time", "budget"], "none", 2), ["none"]);
  assert.deepEqual(toggleOption(["none"], "time", 2), ["time"]);
});
