import { test } from "node:test";
import assert from "node:assert/strict";

import { patientManifest, patientWebUrl } from "./install.ts";

test("the link in the credentials message opens the patient sign-in in the message's language", () => {
  assert.equal(patientWebUrl("https://dash.example", "ar"), "https://dash.example/ar/patient/login");
  assert.equal(patientWebUrl("https://dash.example/", "en"), "https://dash.example/en/patient/login");
});

test("the home-screen app opens on the patient pages, in the right language and direction", () => {
  const ar = patientManifest("ar", "HealthyLife");
  assert.equal(ar.start_url, "/ar/patient");
  assert.equal(ar.scope, "/ar/patient");
  assert.equal(ar.display, "standalone");
  assert.equal(ar.dir, "rtl");
  assert.equal(ar.lang, "ar");
  assert.deepEqual(ar.icons.map((i) => i.sizes), ["192x192", "512x512"]);
  assert.equal(patientManifest("en", "HealthyLife").dir, "ltr");
});

test("an unknown language falls back to Arabic", () => {
  assert.equal(patientManifest("fr", "HealthyLife").start_url, "/ar/patient");
});
