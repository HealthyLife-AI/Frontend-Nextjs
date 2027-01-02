import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { callingCode, countryGroups, defaultCountry, internationalPhone, localPhoneExample } from "./phone.ts";
import { COMMON_ZONES } from "../timezones/api.ts";

const all = () => countryGroups("en", "PS").flatMap((g) => g.countries);

test("a new patient's number starts with the code of the nutritionist's own country", () => {
  assert.equal(defaultCountry({ country: "KW", timezone: "Asia/Gaza" }), "KW");
  // The server answers PS for a country nobody has set, so the clinic's own time zone says it.
  assert.equal(defaultCountry({ country: "PS", timezone: "Europe/London" }), "GB");
  assert.equal(defaultCountry({ country: "PS", timezone: "Asia/Amman" }), "JO");
  assert.equal(callingCode("GB"), "+44");
});

test("without a country or a zone of its own it is +970, as before", () => {
  for (const user of [null, {}, { country: "PS", timezone: null }, { country: "PS", timezone: "Asia/Jerusalem" }, { country: "PS", timezone: "Pacific/Fiji" }]) {
    assert.equal(callingCode(defaultCountry(user)), "+970");
  }
});

test("Europe is in the list, and every code that was there still is", () => {
  const codes = all().map((c) => c.code);
  for (const code of ["+44", "+353", "+49", "+33", "+34", "+39", "+31", "+46", "+48", "+30"]) assert.ok(codes.includes(code), code);
  for (const code of ["+970", "+972", "+962", "+966", "+971", "+965", "+974", "+973", "+968", "+967", "+961", "+963", "+964", "+20", "+90", "+1", "+44"]) assert.ok(codes.includes(code), code);
  assert.ok(codes.every((code) => /^\+[1-9]\d{0,2}$/.test(code)));
  assert.equal(new Set(all().map((c) => c.country)).size, all().length);
});

test("countries are named in the reader's language, and the nutritionist's own part of the world comes first", () => {
  const [first, second] = countryGroups("ar", "PS");
  assert.equal(first.group, "region");
  assert.deepEqual(first.countries.slice(0, 2).map((c) => c.country), ["PS", "IL"]);
  assert.equal(second.countries.find((c) => c.country === "DE")?.name, "ألمانيا");

  const london = countryGroups("en", "GB");
  assert.equal(london[0].group, "europe");
  const names = london[0].countries.map((c) => c.name as string);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, "en")));
});

test("a number typed the local way gets its country's code", () => {
  assert.equal(internationalPhone("GB", "07700 900123"), "+447700900123");
  assert.equal(internationalPhone("PS", "0599 123-456"), "+970599123456");
  assert.equal(internationalPhone("PS", "٠٥٩٩١٢٣٤٥٦"), "+970599123456");
  assert.equal(internationalPhone("US", "1234567890"), "+11234567890");
  // Hungary dials 06, not 0, before a number at home.
  assert.equal(internationalPhone("HU", "06 20 123 4567"), "+36201234567");
});

test("a number typed in full keeps its own code, whatever is picked", () => {
  assert.equal(internationalPhone("PS", "+44 7700 900123"), "+447700900123");
  assert.equal(internationalPhone("GB", "00967771234567"), "+967771234567");
});

test("the example is a number of that country", () => {
  assert.equal(localPhoneExample("GB"), "07700 900123");
  assert.equal(localPhoneExample("KW"), "9123 4567");
  assert.equal(localPhoneExample("PS"), "599 123 456");
});

test("every clinic zone offered has a name in both languages, and its country's code to start with", () => {
  for (const locale of ["ar", "en"]) {
    const { zones } = JSON.parse(readFileSync(new URL(`../../messages/${locale}.json`, import.meta.url), "utf8")).timezones;
    for (const zone of COMMON_ZONES) assert.ok(zones[zone.replace(/\//g, "_")], `${locale} ${zone}`);
  }
  for (const zone of ["Europe/London", "Europe/Dublin", "Europe/Paris", "Europe/Berlin", "Europe/Madrid"]) {
    assert.ok((COMMON_ZONES as readonly string[]).includes(zone), zone);
    assert.notEqual(defaultCountry({ timezone: zone }), "PS", zone);
  }
});
