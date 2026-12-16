import { test } from "node:test";
import assert from "node:assert/strict";

import { retryAfterMs, withRateLimitRetry, type ThrottleEvent } from "./rateLimit.ts";

/** Answers each call with the next status, then 200. */
function server(statuses: number[], retryAfter = "1") {
  let calls = 0;
  const send = async () => {
    const status = statuses[calls++] ?? 200;
    return new Response(null, { status, headers: status === 429 ? { "Retry-After": retryAfter } : {} });
  };
  return { send, calls: () => calls };
}

function recorder() {
  const waits: number[] = [];
  const events: ThrottleEvent[] = [];
  return {
    waits,
    events,
    options: { sleep: async (ms: number) => void waits.push(ms), onThrottle: (e: ThrottleEvent) => void events.push(e) },
  };
}

test("a 429 is retried after Retry-After, and the page gets the data", async () => {
  const api = server([429]);
  const rec = recorder();

  const res = await withRateLimitRetry(api.send, rec.options);

  assert.equal(res.status, 200);
  assert.equal(api.calls(), 2);
  assert.deepEqual(rec.waits, [1000]);
  assert.deepEqual(rec.events, ["retrying", "recovered"]);
});

test("still throttled after the retries: the 429 comes back and is reported", async () => {
  const api = server([429, 429, 429]);
  const rec = recorder();

  const res = await withRateLimitRetry(api.send, rec.options);

  assert.equal(res.status, 429);
  assert.equal(api.calls(), 3);
  assert.deepEqual(rec.events, ["retrying", "retrying", "failed"]);
});

test("any other answer passes straight through, untouched", async () => {
  for (const status of [200, 401, 404, 422, 500]) {
    const api = server([status]);
    const rec = recorder();

    const res = await withRateLimitRetry(api.send, rec.options);

    assert.equal(res.status, status);
    assert.equal(api.calls(), 1);
    assert.deepEqual(rec.events, []);
  }
});

test("the wait follows Retry-After, capped, with a short default", () => {
  assert.equal(retryAfterMs("3"), 3000);
  assert.equal(retryAfterMs("59"), 10000);
  assert.equal(retryAfterMs(null), 2000);
  assert.equal(retryAfterMs("soon"), 2000);
});
