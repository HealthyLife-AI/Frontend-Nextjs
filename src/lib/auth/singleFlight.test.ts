import { test } from "node:test";
import assert from "node:assert/strict";
import { singleFlight } from "./singleFlight.ts";

test("calls made together share one run; the next one runs again", async () => {
  let runs = 0;
  const refresh = singleFlight(async () => ++runs);
  assert.deepEqual(await Promise.all([refresh(), refresh(), refresh()]), [1, 1, 1]);
  assert.equal(await refresh(), 2);
});

test("a failed run does not block the next one", async () => {
  let runs = 0;
  const refresh = singleFlight(async () => {
    if (++runs === 1) throw new Error("offline");
    return "ok";
  });
  await assert.rejects(refresh());
  assert.equal(await refresh(), "ok");
});
