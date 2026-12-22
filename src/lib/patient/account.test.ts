import { test } from "node:test";
import assert from "node:assert/strict";
import { notificationPath, passwordProblems } from "./account.ts";

test("a password is checked by the server's rules before it is sent", () => {
  assert.deepEqual(passwordProblems("abc"), ["length", "upper", "digit"]);
  assert.deepEqual(passwordProblems("ABCDEFG1"), ["lower"]);
  assert.deepEqual(passwordProblems("GoodPass1"), []);
});

test("a notification opens the screen it is about, and an unknown one opens Today", () => {
  assert.equal(notificationPath("nutritionist", "quick_request_answered"), "/patient/care/requests");
  assert.equal(notificationPath("nutritionist", "checkin_due"), "/patient/checkin");
  assert.equal(notificationPath("nutritionist", "appointment_booked"), "/patient/care");
  assert.equal(notificationPath("nutritionist", "review_added"), "/patient/care/reviews");
  assert.equal(notificationPath("education", "education_post"), "/patient/care/posts");
  assert.equal(notificationPath("plan", "anything"), "/patient/plan");
  assert.equal(notificationPath("system", "from_a_newer_server"), "/patient");
});
