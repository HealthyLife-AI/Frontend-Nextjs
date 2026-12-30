import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ComponentProps } from "react";
import { renderToString } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";

import { AuthProvider, useAuth } from "./AuthProvider.tsx";

/**
 * The server is away for a moment (a new version is going out) or the line drops while a nutritionist saves. The
 * page waits for an answer before it frees the button, so a save always gets one, and its typed text is kept.
 */

const SRC = resolve(import.meta.dirname, "../..");
const messages = JSON.parse(readFileSync(join(SRC, "messages/ar.json"), "utf8"));
const realFetch = globalThis.fetch;
afterEach(() => void (globalThis.fetch = realFetch));

/** The dashboard's own session, with an API that can go away. */
async function signedIn() {
  const seen = { away: false, renewals: 0, sent: [] as string[] };
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (url === "/api/auth/refresh") {
      seen.renewals++;
      return Response.json({ access_token: "t1", user: { id: 1, name: "د. ليلى" } });
    }
    if (seen.away) throw new TypeError("Failed to fetch");
    seen.sent.push(`${init?.method} ${url} ${new Headers(init?.headers).get("Authorization")}`);
    return Response.json({ saved: true });
  }) as typeof fetch;

  let auth!: ReturnType<typeof useAuth>;
  const Page = () => ((auth = useAuth()), null);
  renderToString(
    createElement(
      NextIntlClientProvider,
      { locale: "ar", messages, timeZone: "Asia/Hebron" } as ComponentProps<typeof NextIntlClientProvider>,
      createElement(AuthProvider, null, createElement(Page))
    )
  );
  await auth.reconnect();
  return { auth, call: auth.authorizedFetch, seen };
}

test("a save that gets no answer fails with something to say, and works once the server is back", async () => {
  const { call, seen } = await signedIn();
  seen.away = true;
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    const res = await call("/clients/1", { method });
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { message: messages.connection.callFailed });
  }

  seen.away = false;
  assert.equal((await call("/clients/1", { method: "PUT" })).status, 200);
  assert.deepEqual(seen, { away: false, renewals: 1, sent: ["PUT /clients/1 Bearer t1"] }, "still the same session");
});

test("signing in that gets no answer says so too, and is not taken for «Google is not set up» (503)", async () => {
  const { auth, seen } = await signedIn();
  seen.away = true;
  const person = { name: "ليلى", email: "laila@example.test", password: "x", password_confirmation: "x" };
  for (const answer of [auth.login(person.email, "x"), auth.register(person), auth.loginWithGoogle("g1")]) {
    assert.deepEqual(await answer, { ok: false, status: 504, message: messages.connection.callFailed, lockedUntil: undefined, fieldErrors: undefined });
  }
});

test("a page that is loading is not told its patient does not exist: no answer is no answer", async () => {
  const { call, seen } = await signedIn();
  seen.away = true;
  await assert.rejects(call("/clients/1"), TypeError);
});

test("no page throws a save's answer away: it would say «saved» when it was not", () => {
  const files = ["components", "app"].flatMap((folder) => readdirSync(join(SRC, folder), { recursive: true, encoding: "utf8" }).map((name) => join(folder, name)));
  const ignored = files.filter((file) => file.endsWith(".tsx") && /^\s*await \w+\(authorizedFetch/m.test(readFileSync(join(SRC, file), "utf8")));
  assert.deepEqual(ignored, []);
});
