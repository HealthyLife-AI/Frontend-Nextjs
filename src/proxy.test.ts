import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

import proxy from "./proxy.ts";

const get = (path: string, cookie?: string) => proxy(new NextRequest(`http://localhost${path}`, { headers: cookie ? { cookie } : {} }));
const location = (res: Response) => new URL(res.headers.get("location") ?? "http://none").pathname;

test("a dashboard page without hl_refresh still goes to the dashboard login, with ?next", async () => {
  const res = await get("/ar/dashboard/patients");
  assert.equal(res.status, 307);
  assert.equal(location(res), "/ar/login");
  assert.equal(new URL(res.headers.get("location")!).searchParams.get("next"), "/ar/dashboard/patients");
});

test("a dashboard page with hl_refresh passes through to the locale middleware", async () => {
  const res = await get("/en/dashboard", "hl_refresh=r1");
  assert.notEqual(res.status, 307);
  assert.equal(res.headers.get("location"), null);
});

test("the patient cookie does not open the dashboard, and the dashboard cookie does not open the patient pages", async () => {
  assert.equal(location(await get("/ar/dashboard", "hl_patient_refresh=p1")), "/ar/login");
  assert.equal(location(await get("/ar/patient", "hl_refresh=r1")), "/ar/patient/login");
});

test("patient pages without the patient cookie go to the patient sign-in, in the same language", async () => {
  assert.equal(location(await get("/ar/patient")), "/ar/patient/login");
  assert.equal(location(await get("/en/patient/meals/3")), "/en/patient/login");
  assert.equal(location(await get("/en/patient/progress")), "/en/patient/login");
});

test("the patient sign-in page and a patient with the cookie are not redirected", async () => {
  assert.equal((await get("/ar/patient/login")).headers.get("location"), null);
  assert.equal((await get("/ar/patient", "hl_patient_refresh=p1")).headers.get("location"), null);
});

test("public pages are untouched", async () => {
  assert.equal((await get("/ar/login")).headers.get("location"), null);
  assert.equal((await get("/en/privacy")).headers.get("location"), null);
});
