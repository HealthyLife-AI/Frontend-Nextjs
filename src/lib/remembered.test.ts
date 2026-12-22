import { test } from "node:test";
import assert from "node:assert/strict";
import { remembered } from "./remembered.ts";

test("a value is kept until cleared, and an empty one counts as kept", () => {
  assert.equal(remembered.get("list", "none"), "none");
  remembered.set("list", null);
  assert.equal(remembered.has("list"), true);
  assert.equal(remembered.get("list", "none"), null);
  remembered.clear();
  assert.equal(remembered.has("list"), false);
});
