import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

type Messages = { [key: string]: string | Messages };
const messages = (locale: string): Messages => JSON.parse(readFileSync(new URL(`./${locale}.json`, import.meta.url), "utf8"));
const en = messages("en");

const texts = (from: Messages, path = ""): [string, string][] =>
  Object.entries(from).flatMap(([key, value]) => (typeof value === "string" ? [[`${path}${key}`, value] as [string, string]] : texts(value, `${path}${key}.`)));

test("English is British", () => {
  const american = /\b(fiber|celiac|glycemic|catalog|color|center|favorite|behavior|analyze|personalize|organize|canceled|labeled|liters?)\b/i;
  assert.deepEqual(texts(en).filter(([, text]) => american.test(text)), []);
});

/** What someone signed in reads. The public pages say "client", and show an Arabic summary as a sample. */
const inside = texts(Object.fromEntries(Object.entries(en).filter(([part]) => !["home", "guides", "about", "legal"].includes(part))));

test("there is one word for the patient", () => {
  assert.deepEqual(inside.filter(([, text]) => /\bclients?\b/i.test(text)), []);
});

test("no English text has Arabic in it", () => {
  assert.deepEqual(inside.filter(([, text]) => /[\u0600-\u06FF]/.test(text)), []);
});

test("no setting says the weekly summaries are always in Arabic: they follow the nutritionist's language", () => {
  const settings = ["ar", "en"].flatMap((locale) => texts(messages(locale).settings as Messages));
  assert.deepEqual(settings.filter(([, text]) => /summaries are always|دائماً/.test(text)), []);
});
