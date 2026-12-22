import { test } from "node:test";
import assert from "node:assert/strict";
import { QueryCache } from "./cache.ts";

const ok = <T,>(data: T) => ({ ok: true as const, data });

test("a second screen reads the stored answer without a new request until it is stale", async () => {
  let now = 0;
  let calls = 0;
  const cache = new QueryCache(() => now);
  const loader = async () => ok(++calls);

  await cache.load("plan", loader, 1000);
  await cache.load("plan", loader, 1000);
  assert.equal(calls, 1);

  now = 1001;
  await cache.load("plan", loader, 1000);
  assert.equal(cache.get("plan").data, 2);
});

test("two screens asking at once share one request", async () => {
  let calls = 0;
  const cache = new QueryCache();
  const loader = async () => ok(++calls);

  await Promise.all([cache.load("a", loader, 0), cache.load("a", loader, 0)]);
  assert.equal(calls, 1);
});

test("an answer that arrives after sign-out is dropped, so the next patient never sees it", async () => {
  const cache = new QueryCache();
  let release: (value: string) => void = () => {};
  const slow = cache.load<string>("plan", () => new Promise((r) => (release = (v) => r(ok(v)))), 0);

  cache.clear();
  release("first patient's plan");
  await slow;
  assert.equal(cache.get("plan").data, undefined);
});

test("a failed refresh keeps what was on screen and says why", async () => {
  const cache = new QueryCache();
  await cache.load("plan", async () => ok("plan"), 0);
  await cache.load("plan", async () => ({ ok: false as const, status: 403, error: { message: "", code: "follow_up_ended" } }), 0);
  assert.deepEqual([cache.get("plan").data, cache.get("plan").error], ["plan", "ended"]);

  await cache.load("plan", async () => { throw new TypeError("network"); }, 0);
  assert.deepEqual([cache.get("plan").data, cache.get("plan").error], ["plan", "offline"]);
});

test("a change made while a refresh is in flight is not overwritten by the older answer", async () => {
  const cache = new QueryCache();
  await cache.load<number[]>("logs", async () => ok([0]), 0);
  let release: (value: number[]) => void = () => {};
  const slow = cache.load<number[]>("logs", () => new Promise((r) => (release = (v) => r(ok(v)))), 0);
  cache.set<number[]>("logs", () => [1]);
  release([]);
  await slow;
  assert.deepEqual(cache.get("logs").data, [1]);
});

test("a local change to something never loaded does not pose as the whole answer", async () => {
  const cache = new QueryCache();
  cache.set<string[]>("logs", (current) => ["bread", ...current]);
  assert.equal(cache.get("logs").data, undefined);

  await cache.load<string[]>("logs", async () => ok(["bread", "breakfast"]), 1000);
  assert.deepEqual(cache.get("logs").data, ["bread", "breakfast"]);
});

test("a local change does not make an old answer count as fresh", async () => {
  let now = 0;
  const cache = new QueryCache(() => now);
  await cache.load<number[]>("logs", async () => ok([1]), 1000);
  now = 5000;
  cache.set<number[]>("logs", (current) => [2, ...current]);
  await cache.load<number[]>("logs", async () => ok([2, 1, 0]), 1000);
  assert.deepEqual(cache.get("logs").data, [2, 1, 0]);
});
