import { test } from "node:test";
import assert from "node:assert/strict";

import { endsSession, renewSession } from "./renewSession.ts";

const USER = { id: 1, role: "nutritionist" };

/** Answers each request with the next entry, the last one from then on. "down" is a network error. */
function server(...answers: (number | "down")[]) {
  let calls = 0;
  let open = 0;
  let mostOpen = 0;
  const send = async () => {
    const answer = answers[Math.min(calls++, answers.length - 1)];
    mostOpen = Math.max(mostOpen, ++open);
    await new Promise((resolve) => setImmediate(resolve));
    open--;
    if (answer === "down") throw new TypeError("Failed to fetch");
    return Response.json(answer === 200 ? { access_token: "a2", user: USER } : { message: "no" }, { status: answer });
  };
  return { send, calls: () => calls, mostOpen: () => mostOpen };
}

function recorder() {
  const waits: number[] = [];
  return { waits, sleep: async (ms: number) => void waits.push(ms) };
}

test("only an answer that refuses the refresh token ends the session", () => {
  assert.equal(endsSession(401), true); // unknown, expired, already used or revoked
  assert.equal(endsSession(422), true); // no usable token in the cookie: asking again cannot help
  for (const status of [200, 429, 500, 502, 503]) assert.equal(endsSession(status), false, `${status} ended the session`);
  assert.equal(endsSession(null), false, "a network error ended the session");
});

test("a renewal gives the new token and whose session it is", async () => {
  const api = server(200);
  assert.deepEqual(await renewSession(api.send, recorder()), { outcome: "renewed", accessToken: "a2", user: USER });
  assert.equal(api.calls(), 1);
});

test("a refused token ends the session at once", async () => {
  const api = server(401);
  assert.deepEqual(await renewSession(api.send, recorder()), { outcome: "refused" });
  assert.equal(api.calls(), 1);
});

test("one bad answer is asked again, and the session goes on", async () => {
  for (const blip of [500, 502, 503, "down"] as const) {
    const api = server(blip, 200);
    assert.equal((await renewSession(api.send, recorder())).outcome, "renewed", `after ${blip}`);
    assert.equal(api.calls(), 2);
    assert.equal(api.mostOpen(), 1, "two requests at once would spend the single-use token twice");
  }
});

test("no answer after the retries is unreachable, never refused", async () => {
  for (const problem of [500, 502, 503, "down"] as const) {
    const api = server(problem);
    const rec = recorder();
    assert.deepEqual(await renewSession(api.send, rec), { outcome: "unreachable" }, `after ${problem}`);
    assert.equal(api.calls(), 3);
    assert.deepEqual(rec.waits, [1000, 3000]);
  }
});

test("a token refused on a retry still ends the session", async () => {
  const api = server(503, 401);
  assert.deepEqual(await renewSession(api.send, recorder()), { outcome: "refused" });
  assert.equal(api.calls(), 2);
});

test("a renewal that is still throttled has had its retries (withRateLimitRetry)", async () => {
  const api = server(429);
  assert.deepEqual(await renewSession(api.send, recorder()), { outcome: "unreachable" });
  assert.equal(api.calls(), 1);
});

test("a server that takes long to fail does not keep the page waiting for more tries", async () => {
  const api = server(503);
  let clock = 0;
  const slow = () => {
    clock += 12_000;
    return api.send();
  };
  assert.deepEqual(await renewSession(slow, { ...recorder(), now: () => clock }), { outcome: "unreachable" });
  assert.equal(api.calls(), 1);
});

test("a 200 without a token, such as a gateway's own page, is not a renewal", async () => {
  const page = async () => new Response("<html></html>", { status: 200 });
  assert.deepEqual(await renewSession(page, recorder()), { outcome: "unreachable" });
});
