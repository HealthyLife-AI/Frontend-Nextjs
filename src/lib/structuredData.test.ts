import { test } from "node:test";
import assert from "node:assert/strict";
import { faqData, homeData, jsonLd, pageData } from "./structuredData.ts";

test("the homepage tells search engines the name, logo, site and product", () => {
  const graph = homeData("ar", { description: "منصة", tagline: "برنامج", email: "info@healthylifecoach.app" })["@graph"];
  assert.deepEqual(graph.map((item) => item["@type"]), ["Organization", "WebSite", "SoftwareApplication"]);
  assert.equal(graph[0].url, "https://healthylifecoach.app");
  assert.deepEqual(graph[1].alternateName, ["HealthyLife", "healthylifecoach.app"]);
  // Ratings, reviews and prices are never made up.
  assert.doesNotMatch(JSON.stringify(graph), /"(aggregateRating|review|offers|price)"/);
});

test("questions keep their order and their answers", () => {
  const data = faqData([{ question: "كيف أبدأ؟", answer: "أنشئ حسابك." }]);
  assert.equal(data.mainEntity[0].name, "كيف أبدأ؟");
  assert.equal(data.mainEntity[0].acceptedAnswer.text, "أنشئ حسابك.");
});

test("a page says where it sits under the homepage", () => {
  const items = pageData("en", "/privacy", "Privacy").itemListElement;
  assert.deepEqual(items.map((item) => item.item), ["https://healthylifecoach.app/en", "https://healthylifecoach.app/en/privacy"]);
});

test("text in the data can never close the script tag", () => {
  assert.doesNotMatch(jsonLd({ a: "</script><b>" }), /</);
});
