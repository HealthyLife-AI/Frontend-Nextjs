import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const SRC = resolve(import.meta.dirname, "..");

/**
 * Code fetched ahead of its use has to be the code that is used. A second import() of a file beside its `dynamic()` is
 * built into a second copy: that copy came down for nothing, the tab still asked for its own, and after a new version
 * was published that one was gone and the open page broke.
 */
test("a page names each file it loads later only once", () => {
  const twice = readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx"))
    .flatMap((file) => {
      const names = [...readFileSync(join(SRC, file), "utf8").matchAll(/\bimport\("([^"]+)"\)/g)].map((match) => match[1]);
      return names.filter((name, i) => names.indexOf(name) < i).map((name) => `${file}: ${name}`);
    });
  assert.deepEqual(twice, []);
});
