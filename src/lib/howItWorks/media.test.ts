import { test } from "node:test";
import assert from "node:assert/strict";

import { DIAGRAM, VIDEOS } from "./media.ts";

test("there are three video slots with unique ids and a diagram slot", () => {
  assert.equal(VIDEOS.length, 3);
  assert.equal(new Set(VIDEOS.map((v) => v.id)).size, 3);
  assert.ok("src" in DIAGRAM);
});

test("a slot without media is explicitly null, so the page shows a placeholder, never a broken player", () => {
  for (const video of VIDEOS) {
    assert.ok(video.src === null || video.src.startsWith("/"), video.id);
  }
});
