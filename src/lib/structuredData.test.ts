import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { VIDEOS } from "./howItWorks/media.ts";
import { aboutData, faqData, homeData, jsonLd, pageData, videoData } from "./structuredData.ts";

test("the homepage tells search engines the name, logo, site and product", () => {
  const [company, site, product] = homeData("ar", { description: "منصة", tagline: "برنامج", email: "info@healthylifecoach.app" })["@graph"];
  assert.deepEqual([company, site, product].map((item) => item["@type"]), ["Organization", "WebSite", "SoftwareApplication"]);
  assert.equal(company.url, "https://healthylifecoach.app");
  assert.deepEqual(site.alternateName, ["HealthyLife", "healthylifecoach.app"]);
  // Ratings, reviews and prices are never made up.
  assert.doesNotMatch(JSON.stringify([company, site, product]), /"(aggregateRating|review|offers|price)"/);
});

test("the company is one and the same on the homepage and the about page, with its founder and its Instagram", () => {
  const company = { tagline: "برنامج", email: "info@healthylifecoach.app" };
  const about = aboutData({ ...company, locale: "ar", path: "/about", title: "من نحن", description: "", updated: "2026-12-27" })["@graph"];
  assert.deepEqual(about[0], homeData("ar", { ...company, description: "" })["@graph"][0]);
  // The same id the founder's own site uses for him.
  assert.match(JSON.stringify(about[0]), /"founder":\{"@type":"Person","@id":"https:\/\/abdalaziz-almufti\.is-a\.dev\/#person"/);
  assert.match(JSON.stringify(about[0]), /"sameAs":\["https:\/\/www\.instagram\.com\/healthylife\.nutritionist1\/"\]/);
});

test("questions keep their order and their answers, and a guide says when it last changed", () => {
  const questions = [{ question: "كيف أبدأ؟", answer: "أنشئ حسابك." }];
  const data = faqData(questions);
  assert.equal(data.mainEntity[0].name, "كيف أبدأ؟");
  assert.equal(data.mainEntity[0].acceptedAnswer.text, "أنشئ حسابك.");
  assert.match(JSON.stringify(faqData(questions, { locale: "ar", path: "/a", title: "أ", description: "ب", updated: "2026-12-27" })), /"url":"https:\/\/healthylifecoach\.app\/ar\/a".*"dateModified":"2026-12-27"/);
});

test("a video is named with its file, its cover and its length", () => {
  const data = videoData(VIDEOS[1], "تصميم الخطة", "مسودة تراجعها");
  assert.equal(data.contentUrl, "https://healthylifecoach.app/how-it-works/design-plan.mp4");
  assert.equal(data.duration, "PT1M27S");
  assert.ok(existsSync(`public${new URL(data.thumbnailUrl).pathname}`));
});

test("a page says where it sits under the homepage", () => {
  const items = pageData("en", "/privacy", "Privacy").itemListElement;
  assert.deepEqual(items.map((item) => item.item), ["https://healthylifecoach.app/en", "https://healthylifecoach.app/en/privacy"]);
});

test("text in the data can never close the script tag", () => {
  assert.doesNotMatch(jsonLd({ a: "</script><b>" }), /</);
});
