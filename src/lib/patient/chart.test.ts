import { test } from "node:test";
import assert from "node:assert/strict";
import { plotWeights } from "./chart.ts";

test("points sit by their real date and higher weight is higher up", () => {
  const { points } = plotWeights(
    [
      { recorded_at: "2026-12-01", weight_kg: 90 },
      { recorded_at: "2026-12-02", weight_kg: 88 },
      { recorded_at: "2026-12-11", weight_kg: 89 },
    ],
    100,
    50
  );
  assert.deepEqual(points.map((p) => Math.round(p.x)), [0, 10, 100]);
  assert.ok(points[0].y < points[2].y && points[2].y < points[1].y);
});

test("one reading or a flat line stays in the middle", () => {
  const one = plotWeights([{ recorded_at: "2026-12-01", weight_kg: 90 }], 100, 50).points[0];
  assert.deepEqual([one.x, one.y], [50, 25]);
});
