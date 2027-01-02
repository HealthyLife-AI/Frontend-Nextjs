import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";

import sitemap from "../app/sitemap.ts";
import { OLD_DOMAIN_REDIRECT, PRIVATE_PAGE, publicPageMetadata, SITE_URL, siteUrl } from "./siteUrl.ts";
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
    // Searchers in any other language get the English page, like a first visit (proxy.ts).
    "x-default": "https://healthylifecoach.app/en/privacy",
  });
  assert.equal(meta.openGraph.url, "https://healthylifecoach.app/en/privacy");
  assert.equal(publicPageMetadata("ar", "", "Home").alternates.canonical, "https://healthylifecoach.app/ar");
  assert.deepEqual(["ar", "en"].map((locale) => publicPageMetadata(locale, "", "Home").openGraph.locale), ["ar_AR", "en_GB"]);
});

test("a page that changed in one language says so for that one only", () => {
  const changed = new Map(sitemap().map((entry) => [entry.url, entry.lastModified]));
  assert.equal(changed.get("https://healthylifecoach.app/ar"), "2026-12-27");
  assert.equal(changed.get("https://healthylifecoach.app/en"), "2027-01-02");
  assert.equal(changed.get("https://healthylifecoach.app/en/about"), changed.get("https://healthylifecoach.app/ar/about"));
});

test("the old address moves to the new one, except the calls of a tab that is still open", () => {
  assert.deepEqual(OLD_DOMAIN_REDIRECT.has, [{ type: "host", value: "frontend-nextjs-phi-ten.vercel.app" }]);
  assert.equal(OLD_DOMAIN_REDIRECT.destination, "https://healthylifecoach.app/:path");
  const path = new RegExp(`^${OLD_DOMAIN_REDIRECT.source.replace("/:path", "/")}$`);
  for (const moved of ["/", "/ar/patient/login", "/en/privacy", "/apiary"]) assert.ok(path.test(moved), moved);
  for (const kept of ["/api/auth/refresh", "/_next/static/a.js"]) assert.ok(!path.test(kept), kept);
});

test("Google's ownership file is served on the old address too, which its change of address needs", () => {
  const proof = readdirSync(new URL("../../public/", import.meta.url)).filter((name) => /^google[0-9a-f]+\.html$/.test(name));
  assert.equal(proof.length, 1);
  const path = new RegExp(`^${OLD_DOMAIN_REDIRECT.source.replace("/:path", "/")}$`);
  assert.ok(!path.test(`/${proof[0]}`), proof[0]);
});

test("a public page's title carries the brand once, and its shared link has a picture", () => {
  const page = publicPageMetadata("ar", "/privacy", "الخصوصية", "عن البيانات");
  assert.equal(page.title, "الخصوصية | HealthyLife AI");
  assert.equal(publicPageMetadata("ar", "", "برنامج تغذية | HealthyLife AI").title, "برنامج تغذية | HealthyLife AI");
  assert.deepEqual(page.openGraph.images, [{ url: "https://healthylifecoach.app/og/ar.jpg", width: 1200, height: 630, alt: "الخصوصية | HealthyLife AI" }]);
  assert.equal(page.twitter.card, "summary_large_image");
  for (const locale of ["ar", "en"]) assert.ok(statSync(new URL(`../../public/og/${locale}.jpg`, import.meta.url)).size < 300_000);
});

test("a private page stays out of search results", () => {
  assert.deepEqual(PRIVATE_PAGE.robots, { index: false, follow: false });
  for (const layout of ["(dashboard)/layout.tsx", "(auth)/forgot-password/page.tsx", "(auth)/reset-password/page.tsx", "(auth)/verify-email/page.tsx"]) {
    assert.match(readFileSync(new URL(`../app/[locale]/${layout}`, import.meta.url), "utf8"), /metadata.*= PRIVATE_PAGE/, layout);
  }
});

test("a page can have a preview picture of its own", () => {
  const page = publicPageMetadata("en", "/about", "About us", "Who we are", "about");
  assert.equal(page.openGraph.images[0].url, "https://healthylifecoach.app/og/about-en.jpg");
  for (const locale of ["ar", "en"]) assert.ok(statSync(new URL(`../../public/og/about-${locale}.jpg`, import.meta.url)).size < 300_000);
});

test("the key search engines ask for is served by the site, and is the one the workflow sends", () => {
  const key = readFileSync(new URL("../../.github/workflows/indexnow.yml", import.meta.url), "utf8").match(/KEY: (\w+)/)?.[1];
  assert.equal(readFileSync(new URL(`../../public/${key}.txt`, import.meta.url), "utf8"), key);
});
