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

const firstVisit = async (languages: string | null, path = "/", cookie?: string) =>
  location(await proxy(new NextRequest(`http://localhost${path}`, { headers: { ...(languages ? { "accept-language": languages } : {}), ...(cookie ? { cookie } : {}) } })));

test("a first visit opens in English for a browser that does not ask for Arabic", async () => {
  assert.equal(await firstVisit("de-DE,de;q=0.9"), "/en");
  assert.equal(await firstVisit("fr-FR"), "/en");
  assert.equal(await firstVisit("en-GB,en;q=0.9"), "/en");
  assert.equal(await firstVisit("es-ES,es;q=0.9", "/login"), "/en/login");
});

test("Arabic stays the first language for whoever asks for it, or says nothing", async () => {
  assert.equal(await firstVisit("ar-PS,ar;q=0.9,en;q=0.8"), "/ar");
  assert.equal(await firstVisit("tr-TR,tr;q=0.9,ar;q=0.5"), "/ar");
  assert.equal(await firstVisit(null), "/ar"); // a search engine's robot
  assert.equal(await firstVisit("*"), "/ar");
});

test("so does a phone in Hebrew, or set up in an Arab country", async () => {
  assert.equal(await firstVisit("he-IL,he;q=0.9"), "/ar");
  assert.equal(await firstVisit("fr-MA,fr;q=0.9"), "/ar");
  assert.equal(await firstVisit("fr-TN"), "/ar");
});

test("the language someone chose before wins over the browser's", async () => {
  assert.equal(await firstVisit("de-DE", "/", "NEXT_LOCALE=ar"), "/ar");
  assert.equal(await firstVisit("ar", "/", "NEXT_LOCALE=en"), "/en");
});
