import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";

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

test("a filled slot has its video, its cover and its length, and the video is not a raw export", () => {
  for (const video of VIDEOS) {
    if (video.src === null) continue;
    assert.ok(video.seconds > 0, video.id);
    assert.ok(video.poster && existsSync(`public${video.poster}`), `${video.id} poster`);
    assert.ok(statSync(`public${video.src}`).size < 100_000 * video.seconds, `${video.id} is over 100 KB a second`);
  }
});
