import { test } from "node:test";
import assert from "node:assert/strict";

import { OLD_DOMAIN_REDIRECT, publicPageMetadata, SITE_URL, siteUrl } from "./siteUrl.ts";
import { patientWebUrl } from "./patient/install.ts";

test("without a setting the site is the production domain, so a sent link never points elsewhere", () => {
  assert.equal(siteUrl(undefined), "https://healthylifecoach.app");
  assert.equal(siteUrl("  "), "https://healthylifecoach.app");
  assert.equal(siteUrl("http://localhost:3000/"), "http://localhost:3000");
  assert.equal(patientWebUrl(SITE_URL, "ar"), "https://healthylifecoach.app/ar/patient/login");
});

test("a public page names its own address, its other language and its Open Graph link", () => {
  const meta = publicPageMetadata("en", "/privacy", "Privacy", "About data");
  assert.equal(meta.alternates.canonical, "https://healthylifecoach.app/en/privacy");
  assert.deepEqual(meta.alternates.languages, {
    ar: "https://healthylifecoach.app/ar/privacy",
    en: "https://healthylifecoach.app/en/privacy",
    "x-default": "https://healthylifecoach.app/ar/privacy",
  });
  assert.equal(meta.openGraph.url, "https://healthylifecoach.app/en/privacy");
  assert.equal(publicPageMetadata("ar", "", "Home").alternates.canonical, "https://healthylifecoach.app/ar");
});

test("the old address moves to the new one, except the calls of a tab that is still open", () => {
  assert.deepEqual(OLD_DOMAIN_REDIRECT.has, [{ type: "host", value: "frontend-nextjs-phi-ten.vercel.app" }]);
  assert.equal(OLD_DOMAIN_REDIRECT.destination, "https://healthylifecoach.app/:path");
  const path = new RegExp(`^${OLD_DOMAIN_REDIRECT.source.replace("/:path", "/")}$`);
  for (const moved of ["/", "/ar/patient/login", "/en/privacy", "/apiary"]) assert.ok(path.test(moved), moved);
  for (const kept of ["/api/auth/refresh", "/_next/static/a.js"]) assert.ok(!path.test(kept), kept);
});
