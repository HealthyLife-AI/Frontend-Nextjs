import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/** The English homepage has words of its own, not a translation of the Arabic ones. What keeps them true is here. */
const en = JSON.parse(readFileSync(new URL("./en.json", import.meta.url), "utf8"));
const { home, patient, guides } = en;
const words = JSON.stringify(home);

test("it promises nothing that only our own market, or the phone app, has", () => {
  // Food costs are known in three countries; the patient's page in the browser has no offline mode and no push,
  // and the evening reminder is sent only to those with the phone app.
  assert.deepEqual(words.match(/Arabic-first|offline|syncs?|budget|economical|culturally|phone buzz|evening/gi), null);
});

test("the phone it draws speaks with the words of the patient's own page", () => {
  const { mockup } = home.patientApp;
  assert.deepEqual(mockup.nav, ["today", "plan", "progress", "care", "account"].map((tab) => patient.nav[tab]));
  assert.equal(mockup.markEaten, patient.today.ate);
  assert.equal(mockup.swapMeal, patient.today.change);
  assert.equal(mockup.lunchTime.split(" · ")[0], patient.today.next);
  assert.equal(mockup.apptLabel, patient.appointments.next);
  assert.equal(mockup.apptChannel, patient.appointments.channels.video);
  assert.equal(mockup.rowName, patient.checkin.title);
});

test("the free plan is the same number wherever it is named", () => {
  const places = [home.hero.reassurance, home.faq.q1Answer, home.cta.note, guides.clinic.faq[0].a];
  assert.deepEqual(places.map((text) => text.match(/up to (\d+) active/)?.[1]), places.map(() => "5"));
});

test("Sara's week has the same numbers in every picture", () => {
  // 92% is drawn by the ring in HeroVisual.tsx, 86% is the week before.
  assert.deepEqual([...new Set(words.match(/\d+%/g))].sort(), ["86%", "92%"]);
});

test("its title and description fit a search result", () => {
  assert.ok(home.meta.title.length <= 70, `${home.meta.title.length}`);
  assert.ok(home.meta.description.length <= 160, `${home.meta.description.length}`);
});
