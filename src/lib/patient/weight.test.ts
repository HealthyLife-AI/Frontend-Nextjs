import { test } from "node:test";
import assert from "node:assert/strict";

import { parseWeight, weightSummary } from "./weight.ts";

test("a weight typed with a comma, Arabic digits or the Arabic decimal mark is read", () => {
  assert.equal(parseWeight("82.5"), 82.5);
  assert.equal(parseWeight("82,5"), 82.5);
  assert.equal(parseWeight("٨٢٫٥"), 82.5);
  assert.equal(parseWeight(" 90 "), 90);
});

test("an empty, non-numeric or out-of-range weight is refused", () => {
  for (const raw of ["", "abc", "0", "0.5", "501", "82.5.1"]) assert.equal(parseWeight(raw), null, raw);
});

test("the summary is the latest reading and the change since the first one", () => {
  const trend = [
    { recorded_at: "2026-12-01", weight_kg: 90 },
    { recorded_at: "2026-12-08", weight_kg: 88.4 },
    { recorded_at: "2026-12-15", weight_kg: 87.2 },
  ];
  assert.deepEqual(weightSummary(trend), { latest: 87.2, latestDate: "2026-12-15", change: -2.8 });
  assert.deepEqual(weightSummary([trend[0]]), { latest: 90, latestDate: "2026-12-01", change: null });
  assert.equal(weightSummary([]), null);
});
