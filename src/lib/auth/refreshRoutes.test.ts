import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

import { POST as dashboardRefresh } from "../../app/api/auth/refresh/route.ts";
import { POST as patientRefresh } from "../../app/api/patient/auth/refresh/route.ts";

/** The dashboard and the patient web app renew alike, each on its own cookie. */
const SESSIONS = [
  { name: "dashboard", refresh: dashboardRefresh, cookie: "hl_refresh" },
  { name: "patient", refresh: patientRefresh, cookie: "hl_patient_refresh" },
];

type Answer = { status: number; body: string } | "down";

const json = (status: number, body: unknown = { message: "no" }): Answer => ({ status, body: JSON.stringify(body) });

/** What the route tells the browser when Laravel gives `answer` to `/auth/refresh`; "down" cannot be reached. */
async function renew({ refresh, cookie }: (typeof SESSIONS)[number], answer: Answer) {
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request) => {
    if (String(input).endsWith("/auth/me")) return Response.json({ id: 1 });
    if (answer === "down") throw new TypeError("fetch failed");
    return new Response(answer.body, { status: answer.status });
  }) as typeof fetch;

  try {
    return await refresh(new NextRequest("http://localhost/refresh", { method: "POST", headers: { cookie: `${cookie}=r1` } }));
  } finally {
    globalThis.fetch = original;
  }
}

for (const session of SESSIONS) {
  test(`${session.name}: an API that fails or cannot be reached keeps the cookie, and the browser gets a 503`, async () => {
    for (const answer of [json(500), { status: 502, body: "<html>Bad Gateway</html>" }, json(503), "down"] as const) {
      const res = await renew(session, answer);
      const what = answer === "down" ? answer : String(answer.status);
      assert.equal(res.headers.get("set-cookie"), null, `${what} touched the cookie`);
      assert.equal(res.status, 503, `${what} was passed on as ${res.status}`);
    }
  });

  test(`${session.name}: a refused token ends the session and clears the cookie`, async () => {
    for (const status of [401, 422]) {
      const res = await renew(session, json(status));
      assert.equal(res.status, status);
      assert.equal(res.cookies.get(session.cookie)?.maxAge, 0, `${status} left the cookie`);
    }
  });

  test(`${session.name}: a throttled renewal keeps the cookie and is passed on for the browser to retry`, async () => {
    const res = await renew(session, json(429));
    assert.equal(res.status, 429);
    assert.equal(res.headers.get("set-cookie"), null);
  });

  test(`${session.name}: a 200 without a token pair is no renewal, and no refusal either`, async () => {
    for (const answer of [{ status: 200, body: "<html></html>" }, json(200, {}), json(200, { access_token: "a2" })]) {
      const res = await renew(session, answer);
      assert.equal(res.headers.get("set-cookie"), null);
      assert.equal(res.status, 503);
    }
  });

  test(`${session.name}: a renewal rotates its own cookie only`, async () => {
    const res = await renew(session, json(200, { access_token: "a2", refresh_token: "r2", expires_in: 900 }));
    assert.deepEqual(await res.json(), { access_token: "a2", expires_in: 900, user: { id: 1 } });
    assert.deepEqual(res.cookies.getAll().map(({ name, value }) => [name, value]), [[session.cookie, "r2"]]);
  });
}
