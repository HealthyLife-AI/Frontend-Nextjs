import { test } from "node:test";
import assert from "node:assert/strict";

import { listAdminNutritionists, listAdminPatients } from "./api.ts";

/** The address a list asks for. */
async function asked(list: typeof listAdminPatients | typeof listAdminNutritionists, params: Parameters<typeof listAdminPatients>[1]) {
  let path = "";
  await list(async (to) => {
    path = to;
    return new Response("{}");
  }, params);
  return path;
}

test("the patients' list asks for the choice on screen, and for nothing when there is none", async () => {
  assert.equal(await asked(listAdminPatients, { q: "", activity: null, page: 1 }), "/admin/clients");
  assert.equal(await asked(listAdminPatients, { q: "PT-104", activity: "stopped", page: 2 }), "/admin/clients?q=PT-104&activity=stopped&page=2");
});

test("the nutritionists' list asks as before", async () => {
  assert.equal(await asked(listAdminNutritionists, { q: "", activity: null, page: 1 }), "/admin/nutritionists");
  assert.equal(await asked(listAdminNutritionists, { q: "ليلى", activity: "away", page: 3 }), `/admin/nutritionists?q=${encodeURIComponent("ليلى")}&activity=away&page=3`);
});
