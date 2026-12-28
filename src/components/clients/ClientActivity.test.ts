import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";

import type { Client } from "@/lib/clients/types";
import { ClientActivity } from "./ClientActivity.tsx";

const messages = JSON.parse(readFileSync(new URL("../../messages/ar.json", import.meta.url), "utf8"));
const inArabic = { locale: "ar", messages, timeZone: "Asia/Hebron" } as ComponentProps<typeof NextIntlClientProvider>;
const twoHoursAgo = new Date(Date.now() - 2 * 3_600_000).toISOString();
const shown = (client: object) => renderToStaticMarkup(createElement(NextIntlClientProvider, inArabic, createElement(ClientActivity, { client: client as Client })));

test("a patient who uses the app: the state in a word and how long ago, with the exact time behind it", () => {
  const html = shown({ status: "active", activity: "active", last_active_at: twoHoursAgo });
  assert.match(html, /نشط/);
  assert.match(html, new RegExp(`<time dateTime="${twoHoursAgo}" title="[^"]+"[^>]*>قبل ساعتين</time>`));
});

test("before the first sign-in it says so, and no time", () => {
  const html = shown({ status: "pending", activity: "none", last_active_at: null });
  assert.match(html, /لم يسجّل الدخول بعد/);
  assert.doesNotMatch(html, /<time/);
});

test("a server that does not send it yet: the word that was there before", () => {
  assert.match(shown({ status: "active" }), /مفعّل/);
});
