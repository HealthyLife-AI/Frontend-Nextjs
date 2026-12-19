import { test } from "node:test";
import assert from "node:assert/strict";

import { checklistState, type ChecklistInput } from "./checklist.ts";

const base: ChecklistInput = { patientCount: 0, firstPatientHasPlan: false, anyPatientSignedIn: false, credentialsSharedHere: false };

test("a new nutritionist has three open steps, in order", () => {
  const state = checklistState(base);
  assert.deepEqual(state.steps, [
    { id: "addPatient", done: false },
    { id: "designPlan", done: false },
    { id: "sendCredentials", done: false },
  ]);
  assert.equal(state.visible, true);
  assert.equal(state.doneCount, 0);
  assert.equal(state.nextStep, "addPatient");
});

test("each step is ticked by what actually happened", () => {
  assert.deepEqual(checklistState({ ...base, patientCount: 1 }).steps.map((s) => s.done), [true, false, false]);
  assert.deepEqual(checklistState({ ...base, patientCount: 1, firstPatientHasPlan: true }).steps.map((s) => s.done), [true, true, false]);
  const sent = checklistState({ ...base, patientCount: 1, firstPatientHasPlan: true, credentialsSharedHere: true });
  assert.deepEqual(sent.steps.map((s) => s.done), [true, true, true]);
  assert.equal(sent.doneCount, 3);
});

test("the next step is the first one still open", () => {
  assert.equal(checklistState({ ...base, patientCount: 2 }).nextStep, "designPlan");
  assert.equal(checklistState({ ...base, patientCount: 1, firstPatientHasPlan: true }).nextStep, "sendCredentials");
});

test("it hides once all three are done", () => {
  const done = checklistState({ ...base, patientCount: 1, firstPatientHasPlan: true, credentialsSharedHere: true });
  assert.equal(done.visible, false);
  assert.equal(done.nextStep, null);
});

test("it hides for a nutritionist whose patients already sign in: they are past first run", () => {
  const state = checklistState({ ...base, patientCount: 4, anyPatientSignedIn: true });
  assert.equal(state.visible, false);
});

test("a patient who signed in counts as credentials sent", () => {
  const state = checklistState({ ...base, patientCount: 1, firstPatientHasPlan: false, anyPatientSignedIn: true });
  assert.equal(state.steps[2].done, true);
});
