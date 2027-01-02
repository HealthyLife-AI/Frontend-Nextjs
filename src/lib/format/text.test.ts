import { test } from "node:test";
import assert from "node:assert/strict";

import { bareName, joinList } from "./text.ts";

test("a list is joined with the comma of its language", () => {
  assert.equal(joinList(["Milk", "Eggs"], "en"), "Milk, Eggs");
  assert.equal(joinList(["حليب", "بيض"], "ar"), "حليب، بيض");
});

test("a name without its title, so that the picture's letter is the person's own", () => {
  for (const [name, bare] of [["د. سارة أحمد", "سارة أحمد"], ["د سارة", "سارة"], ["Dr. Emma Clarke", "Emma Clarke"], ["Dr Emma Clarke", "Emma Clarke"], ["dr.emma", "emma"]]) {
    assert.equal(bareName(name), bare);
  }
  for (const name of ["دانا حسن", "Drew Miller", "Andrew"]) assert.equal(bareName(name), name);
});
