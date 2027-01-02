import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

type Messages = { [key: string]: string | Messages };
const messages = (locale: string): Messages => JSON.parse(readFileSync(new URL(`./${locale}.json`, import.meta.url), "utf8"));
const en = messages("en");

const texts = (from: Messages, path = ""): [string, string][] =>
  Object.entries(from).flatMap(([key, value]) => (typeof value === "string" ? [[`${path}${key}`, value] as [string, string]] : texts(value, `${path}${key}.`)));

test("English is British", () => {
  const american = /\b(fiber|celiac|glycemic|catalog|color|center|favorite|behavior|analyze|personalize|organize|canceled|labeled|liters?|practicing|math|whole[- ]wheat)\b/i;
  assert.deepEqual(texts(en).filter(([, text]) => american.test(text)), []);
});

/** The homepage and what someone signed in reads. The guides, the page about us and the policies still say "client". */
const inside = texts(Object.fromEntries(Object.entries(en).filter(([part]) => !["guides", "about", "legal"].includes(part))));

test("there is one word for the patient", () => {
  assert.deepEqual(inside.filter(([, text]) => /\bclients?\b/i.test(text)), []);
});

test("no English text has Arabic in it, but for the language's own name", () => {
  assert.deepEqual(inside.filter(([, text]) => /[\u0600-\u06FF]/.test(text)), [["home.why.visual.langAr", "العربية"]]);
});

test("no setting says the weekly summaries are always in Arabic: they follow the nutritionist's language", () => {
  const settings = ["ar", "en"].flatMap((locale) => texts(messages(locale).settings as Messages));
  assert.deepEqual(settings.filter(([, text]) => /summaries are always|دائماً/.test(text)), []);
});
