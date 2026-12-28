import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

import { POST as dashboardRefresh } from "../../app/api/auth/refresh/route.ts";
import { POST as dashboardLogout } from "../../app/api/auth/logout/route.ts";
import { POST as patientRefresh } from "../../app/api/patient/auth/refresh/route.ts";
import { POST as patientLogout } from "../../app/api/patient/auth/logout/route.ts";
import { notReached, renew, sendWithSession, type Renewal } from "./renewal.ts";

/**
 * A session ends when the server refuses it, and only then. An error, a gateway's page during a release or no
 * answer at all says nothing about it: the cookie stays and the page asks again.
 */

const realFetch = globalThis.fetch;
afterEach(() => void (globalThis.fetch = realFetch));

const HTML = "<html>Bad gateway</html>";
/** Laravel (or what stands in front of it) answers every call like this; null is no answer at all. */
const server = (answer: { status: number; body: string } | null) => {
  globalThis.fetch = (async () => {
    if (!answer) throw new TypeError("fetch failed");
    return new Response(answer.body, { status: answer.status });
  }) as typeof fetch;
};

const SESSIONS = [
  { who: "dashboard", refresh: dashboardRefresh, logout: dashboardLogout, cookie: "hl_refresh" },
  { who: "patient", refresh: patientRefresh, logout: patientLogout, cookie: "hl_patient_refresh" },
];
const post = (cookie: string) => new NextRequest("http://localhost/api", { method: "POST", headers: { cookie: `${cookie}=r1` } });

for (const { who, refresh, logout, cookie } of SESSIONS) {
  test(`${who}: a server that fails or cannot be reached leaves the session's cookie alone`, async () => {
    const failures = [
      { status: 500, body: "{}" },
      { status: 502, body: HTML },
      { status: 503, body: "{}" },
      { status: 404, body: HTML },
      { status: 200, body: HTML },
      null,
    ];
    for (const failure of failures) {
      server(failure);
      const res = await refresh(post(cookie));
      const label = failure ? `${failure.status} ${failure.body}` : "no answer";
      assert.equal(res.cookies.get(cookie), undefined, label);
      assert.ok(res.status >= 400 && res.status !== 401, `${label} → ${res.status}`);
    }
  });

  test(`${who}: a token the server refuses is cleared`, async () => {
    for (const status of [401, 422]) {
      server({ status, body: "{}" });
      const res = await refresh(post(cookie));
      assert.equal(res.status, status);
      assert.equal(res.cookies.get(cookie)?.maxAge, 0);
    }
  });

  test(`${who}: signing out clears the cookie even when the server cannot be reached`, async () => {
    server(null);
    const res = await logout(post(cookie));
    assert.equal(res.status, 200);
    assert.equal(res.cookies.get(cookie)?.maxAge, 0);
  });
}

/** Asks once per status given (null: no answer), and notes how long it waited in between. */
function asking(statuses: (number | null)[]) {
  const waits: number[] = [];
  let calls = 0;
  const ask = async () => {
    const status = statuses[calls++];
    if (status == null) throw new TypeError("Failed to fetch");
    return Response.json(status === 200 ? { access_token: "a2", user: { id: 1 } } : {}, { status });
  };
  return { waits, calls: () => calls, answer: () => renew(ask, async (ms) => void waits.push(ms)) };
}

test("a passing error is asked again, and nobody notices", async () => {
  for (const first of [500, 503, null]) {
    const a = asking([first, 200]);
    assert.deepEqual(await a.answer(), { kind: "renewed", accessToken: "a2", user: { id: 1 } });
    assert.deepEqual(a.waits, [1000]);
  }
});

test("a refusal is final at once", async () => {
  const a = asking([401]);
  assert.deepEqual(await a.answer(), { kind: "refused" });
  assert.equal(a.calls(), 1);
});

test("errors to the end are not a refusal", async () => {
  const a = asking([500, 502, null]);
  assert.deepEqual(await a.answer(), { kind: "unreachable" });
  assert.equal(a.calls(), 3);
});

test("a server that takes long to fail is not asked again while a page is waiting", async () => {
  let clock = 0;
  let calls = 0;
  const hangs = async () => {
    calls++;
    clock += 10_050;
    throw new TypeError("Failed to fetch");
  };
  assert.deepEqual(await renew(hangs, async () => {}, () => clock), { kind: "unreachable" });
  assert.equal(calls, 1);
});

test("a throttle that outlasted its own retries is not a refusal, and is not pressed further", async () => {
  const a = asking([429]);
  assert.deepEqual(await a.answer(), { kind: "unreachable" });
  assert.equal(a.calls(), 1);
});

/** A page's call to an API that accepts only "new": the token in hand, and how renewing it ends. */
function pageCall(renewal: Renewal, { token = "old" as string | null, renewedMeanwhile = false } = {}) {
  const seen = { sent: [] as string[], renewals: 0, signedOut: 0 };
  const send = async (used: string) => {
    seen.sent.push(used);
    if (renewedMeanwhile) token = "new";
    return Response.json({}, { status: used === "new" ? 200 : 401 });
  };
  const answer = sendWithSession(send, {
    token: () => token,
    renew: async () => (seen.renewals++, renewal),
    refused: () => void seen.signedOut++,
    unreachable: () => notReached("Try again."),
  });
  return { answer, seen };
}
const RENEWED: Renewal = { kind: "renewed", accessToken: "new", user: null };

test("a call whose session cannot be renewed right now fails, and nobody is signed out", async () => {
  const { answer, seen } = pageCall({ kind: "unreachable" });
  const res = await answer;
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { message: "Try again." });
  assert.equal(seen.signedOut, 0);
});

test("a call whose session the server refused signs out", async () => {
  for (const token of ["old", null]) {
    const { answer, seen } = pageCall({ kind: "refused" }, { token });
    assert.equal((await answer).status, 401);
    assert.equal(seen.signedOut, 1);
  }
});

test("an expired token is renewed and the call sent again", async () => {
  const { answer, seen } = pageCall(RENEWED);
  assert.equal((await answer).status, 200);
  assert.deepEqual(seen, { sent: ["old", "new"], renewals: 1, signedOut: 0 });
});

test("a token another call renewed meanwhile is used without asking again", async () => {
  const { answer, seen } = pageCall(RENEWED, { renewedMeanwhile: true });
  assert.equal((await answer).status, 200);
  assert.deepEqual(seen, { sent: ["old", "new"], renewals: 0, signedOut: 0 });
});
