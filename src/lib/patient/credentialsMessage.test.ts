import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const load = (locale: string) => JSON.parse(readFileSync(new URL(`../../messages/${locale}.json`, import.meta.url), "utf8")).credentials.message;

test("the credentials message never tells a web patient to change the password in the app", () => {
  for (const [locale, forbidden] of [["ar", /من داخل التطبيق/], ["en", /in the app/i]] as const) {
    const m = load(locale);
    for (const key of ["newHint", "resetHint"]) assert.doesNotMatch(m[key], forbidden, `${locale}.${key}`);
  }
});

test("both hints send the password change to the nutritionist", () => {
  assert.equal(load("ar").newHint, "ادخل من الرابط أو من التطبيق بهذه البيانات. لتغيير كلمة المرور تواصل مع أخصائيك.");
  assert.equal(load("en").newHint, "Sign in from the link or the app with these details. To change your password, contact your nutritionist.");
  assert.match(load("ar").resetHint, /تواصل مع أخصائيك/);
  assert.match(load("en").resetHint, /contact your nutritionist/);
});
