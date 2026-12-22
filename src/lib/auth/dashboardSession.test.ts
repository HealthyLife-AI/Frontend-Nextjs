import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

import { POST as login } from "../../app/api/auth/login/route.ts";
import { POST as refresh } from "../../app/api/auth/refresh/route.ts";
import { POST as logout } from "../../app/api/auth/logout/route.ts";

/**
 * The patient web session reuses session.ts's cookie helpers and shares proxy.ts. These pin the dashboard's own
 * login, refresh and logout: same cookie name, same attributes, same bodies.
 */

type Call = { url: string; body: unknown };

function stubLaravel(answers: Record<string, { status: number; body: unknown }>): { calls: Call[]; restore: () => void } {
  const calls: Call[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const path = String(input).replace(/^.*\/api\/v1/, "");
    calls.push({ url: path, body: init?.body ? JSON.parse(String(init.body)) : null });
    const a = answers[path] ?? { status: 404, body: null };
    return new Response(JSON.stringify(a.body), { status: a.status, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;

  return { calls, restore: () => void (globalThis.fetch = original) };
}

const req = (path: string, body?: unknown, cookie?: string) =>
  new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const session = { user: { id: 1, role: "nutritionist" }, access_token: "a1", refresh_token: "r1", expires_in: 900 };

test("dashboard login keeps the refresh token in hl_refresh only, never in the body, and passes email+password through", async () => {
  const stub = stubLaravel({ "/auth/login": { status: 200, body: session } });
  try {
    const res = await login(req("/api/auth/login", { email: "n@x.test", password: "pw" }));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { user: session.user, access_token: "a1", expires_in: 900 });
    const cookie = res.cookies.get("hl_refresh");
    assert.equal(cookie?.value, "r1");
    assert.equal(cookie?.httpOnly, true);
    assert.equal(cookie?.sameSite, "lax");
    assert.equal(cookie?.maxAge, 60 * 60 * 24 * 30);
    assert.equal(res.cookies.get("hl_patient_refresh"), undefined);
    assert.deepEqual(stub.calls[0].body, { email: "n@x.test", password: "pw" });
  } finally {
    stub.restore();
  }
});

test("dashboard login still accepts a nutritionist (no patient-only rule leaked in) and forwards a 401", async () => {
  const stub = stubLaravel({ "/auth/login": { status: 401, body: { message: "These credentials do not match our records." } } });
  try {
    const res = await login(req("/api/auth/login", { email: "n@x.test", password: "bad" }));
    assert.equal(res.status, 401);
    assert.equal(res.cookies.get("hl_refresh"), undefined);
  } finally {
    stub.restore();
  }
});

test("dashboard refresh rotates hl_refresh and says whose session it is, and clears it when the token is refused", async () => {
  let stub = stubLaravel({
    "/auth/refresh": { status: 200, body: { access_token: "a2", refresh_token: "r2", expires_in: 900 } },
    "/auth/me": { status: 200, body: session.user },
  });
  try {
    const ok = await refresh(req("/api/auth/refresh", undefined, "hl_refresh=r1"));
    assert.deepEqual(await ok.json(), { access_token: "a2", expires_in: 900, user: session.user });
    assert.equal(ok.cookies.get("hl_refresh")?.value, "r2");
    assert.deepEqual(stub.calls[0].body, { refresh_token: "r1" });
  } finally {
    stub.restore();
  }

  stub = stubLaravel({ "/auth/refresh": { status: 401, body: { message: "no" } } });
  try {
    const bad = await refresh(req("/api/auth/refresh", undefined, "hl_refresh=r1"));
    assert.equal(bad.status, 401);
    assert.equal(bad.cookies.get("hl_refresh")?.maxAge, 0);
  } finally {
    stub.restore();
  }
});

test("the new refresh token is kept even when asking who it is fails", async () => {
  const stub = stubLaravel({
    "/auth/refresh": { status: 200, body: { access_token: "a2", refresh_token: "r2", expires_in: 900 } },
    "/auth/me": { status: 500, body: null },
  });
  try {
    const res = await refresh(req("/api/auth/refresh", undefined, "hl_refresh=r1"));
    assert.equal((await res.json()).user, null);
    assert.equal(res.cookies.get("hl_refresh")?.value, "r2");
  } finally {
    stub.restore();
  }
});

test("dashboard refresh ignores the patient cookie", async () => {
  const stub = stubLaravel({});
  try {
    const res = await refresh(req("/api/auth/refresh", undefined, "hl_patient_refresh=p1"));
    assert.equal(res.status, 401);
    assert.equal(stub.calls.length, 0);
  } finally {
    stub.restore();
  }
});

test("dashboard logout revokes its own token and clears hl_refresh", async () => {
  const stub = stubLaravel({ "/auth/logout": { status: 200, body: {} } });
  try {
    const res = await logout(req("/api/auth/logout", undefined, "hl_refresh=r1; hl_patient_refresh=p1"));
    assert.equal(res.status, 200);
    assert.equal(res.cookies.get("hl_refresh")?.maxAge, 0);
    assert.equal(res.cookies.get("hl_patient_refresh"), undefined);
    assert.deepEqual(stub.calls[0].body, { refresh_token: "r1" });
  } finally {
    stub.restore();
  }
});
