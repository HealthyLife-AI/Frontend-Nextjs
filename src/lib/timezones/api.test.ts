import { test } from "node:test";
import assert from "node:assert/strict";

import { cityOf } from "./api.ts";

test("a zone we have no name for is shown by its city", () => {
  assert.equal(cityOf("Europe/Prague"), "Prague");
  assert.equal(cityOf("America/Argentina/Buenos_Aires"), "Buenos Aires");
  assert.equal(cityOf("UTC"), "UTC");
});
