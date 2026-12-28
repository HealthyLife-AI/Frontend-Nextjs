import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

import { Form } from "./Form.tsx";

const COMPONENTS = resolve(import.meta.dirname, "..");

test("pressed before the page is ready, it goes nowhere and React keeps the press", () => {
  const html = renderToString(createElement(Form, { onSubmit: () => {} }, createElement("input", { type: "password", name: "password" })));
  assert.match(html, /<form[^>]* action="javascript:/, "the browser would send the fields to the page's own address");
  assert.match(html, /reactFormReplay/);
});

test("every form on a page without a session is this one", () => {
  const files = ["auth", "guides", "home", "legal"].flatMap((folder) => readdirSync(join(COMPONENTS, folder)).map((name) => join(folder, name)));
  const plain = [...files, "patient/PatientLoginForm.tsx"].filter((file) => file.endsWith(".tsx") && /<form\b/.test(readFileSync(join(COMPONENTS, file), "utf8")));
  assert.deepEqual(plain, []);
});
