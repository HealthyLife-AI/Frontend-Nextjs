import { test } from "node:test";
import assert from "node:assert/strict";

import { isPatientAppPath, loginFailureKey, PATIENT_ROLE } from "./access.ts";

test("only a client account may hold a patient web session", () => {
  assert.equal(PATIENT_ROLE, "client");
});

test("the patient pages are gated, the patient sign-in page is not", () => {
  assert.equal(isPatientAppPath("/ar/patient"), true);
  assert.equal(isPatientAppPath("/en/patient/meals/3"), true);
  assert.equal(isPatientAppPath("/ar/patient/login"), false);
  assert.equal(isPatientAppPath("/ar/patients"), false);
  assert.equal(isPatientAppPath("/ar/dashboard/patients"), false);
  assert.equal(isPatientAppPath("/fr/patient"), false);
});

test("each sign-in refusal maps to its own message", () => {
  assert.equal(loginFailureKey(401, null), "invalidCredentials");
  assert.equal(loginFailureKey(423, null), "locked");
  assert.equal(loginFailureKey(403, "follow_up_ended"), "followUpEnded");
  assert.equal(loginFailureKey(403, "not_a_patient"), "notPatient");
  assert.equal(loginFailureKey(429, null), "tooMany");
  assert.equal(loginFailureKey(422, null), "invalidCredentials");
  assert.equal(loginFailureKey(500, null), "generic");
  assert.equal(loginFailureKey(0, null), "offline");
});
