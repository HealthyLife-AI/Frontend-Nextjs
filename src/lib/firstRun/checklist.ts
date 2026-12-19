/**
 * The new nutritionist's three first steps (audit FE-03): add the first
 * patient, design their plan, send them the sign-in details. What is "done"
 * comes from what exists, never from a click on the checklist itself. No
 * imports, so `npm test` runs it as is.
 */

export type StepId = "addPatient" | "designPlan" | "sendCredentials";

export type ChecklistInput = {
  patientCount: number;
  /** The first patient has any plan. */
  firstPatientHasPlan: boolean;
  /** Some patient has already signed in (the sign-in details reached them). */
  anyPatientSignedIn: boolean;
  /** The WhatsApp button was pressed on this device (the server cannot know). */
  credentialsSharedHere: boolean;
};

export type ChecklistState = {
  steps: { id: StepId; done: boolean }[];
  doneCount: number;
  nextStep: StepId | null;
  /** Shown while a step is open and no patient has signed in yet. */
  visible: boolean;
};

export function checklistState(input: ChecklistInput): ChecklistState {
  const steps: ChecklistState["steps"] = [
    { id: "addPatient", done: input.patientCount >= 1 },
    { id: "designPlan", done: input.firstPatientHasPlan },
    { id: "sendCredentials", done: input.anyPatientSignedIn || input.credentialsSharedHere },
  ];
  const doneCount = steps.filter((step) => step.done).length;

  return {
    steps,
    doneCount,
    nextStep: steps.find((step) => !step.done)?.id ?? null,
    visible: doneCount < steps.length && !input.anyPatientSignedIn,
  };
}
