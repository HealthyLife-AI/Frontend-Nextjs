import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { CLIENT_MESSAGES, NOT_IN_DASHBOARD, pickMessages } from "./clientMessages.ts";

const SRC = resolve(import.meta.dirname, "..");
const APP = join(SRC, "app/[locale]");
const ar = JSON.parse(readFileSync(join(SRC, "messages/ar.json"), "utf8"));

function tsxFiles(path: string): string[] {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path).flatMap((name) => tsxFiles(join(path, name))).filter((file) => file.endsWith(".tsx"));
}

function resolveImport(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? join(SRC, spec.slice(2)) : spec.startsWith(".") ? join(dirname(from), spec) : null;
  if (!base) return null;
  return [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")].find((file) => existsSync(file) && statSync(file).isFile()) ?? null;
}

/** Every namespace the client components reachable from `roots` read with useTranslations. */
function clientNamespaces(roots: string[]): Set<string> {
  const found = new Set<string>();
  const seen = new Set<string>();

  const visit = (file: string, inClient: boolean) => {
    const source = readFileSync(file, "utf8");
    const client = inClient || /^\s*["']use client["']/.test(source);
    const key = `${file}|${client}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (client) {
      assert.doesNotMatch(source, /useTranslations\(\s*[^"'\s]/, `${file}: name the namespace as a plain string, so it can be checked`);
      for (const match of source.matchAll(/useTranslations\(\s*["']([^"']+)["']/g)) found.add(match[1]);
    }
    for (const match of source.matchAll(/(?:from|import\()\s*["']([^"']+)["']/g)) {
      const target = resolveImport(file, match[1]);
      if (target) visit(target, client);
    }
  };
  roots.forEach((root) => visit(root, false));

  return found;
}

const PARTS: Record<keyof typeof CLIENT_MESSAGES, string[]> = {
  home: [join(APP, "page.tsx")],
  legal: ["privacy", "terms", "account-deletion", "about", "[guide]"].map((name) => join(APP, name)),
  auth: [join(APP, "(auth)")],
  patient: [join(APP, "patient")],
};

for (const [part, roots] of Object.entries(PARTS)) {
  test(`${part}: every message its client components read is sent to the browser`, () => {
    const listed = CLIENT_MESSAGES[part as keyof typeof CLIENT_MESSAGES] as readonly string[];
    const missing = [...clientNamespaces(roots.flatMap(tsxFiles))].filter((ns) => !listed.some((path) => ns === path || ns.startsWith(`${path}.`)));
    assert.deepEqual(missing, []);
  });
}

test("dashboard: nothing it reads is left out", () => {
  const used = [...clientNamespaces(tsxFiles(join(APP, "(dashboard)")))];
  assert.ok(used.length > 20);
  assert.deepEqual(used.filter((ns) => (NOT_IN_DASHBOARD as readonly string[]).includes(ns.split(".")[0])), []);
});

test("a nested namespace is picked without its siblings, and a wrong one is refused", () => {
  assert.deepEqual(pickMessages({ home: { nav: { a: "1" }, faq: { b: "2" } }, x: "3" }, ["home.nav"]), { home: { nav: { a: "1" } } });
  assert.throws(() => pickMessages({}, ["home.nav"]));
  for (const paths of Object.values(CLIENT_MESSAGES)) pickMessages(ar, paths);
});
