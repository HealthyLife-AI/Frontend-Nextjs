/**
 * Makes the PDFs of the guides that have a sheet to print (public/files), from the
 * pages themselves, so a number or a field is only ever written in one place. Run it
 * after changing the calorie table or the intake form, with the site running:
 *
 *   npm run dev
 *   npm run guide-files
 *
 * It uses the Google Chrome already on the computer.
 */
import { statSync } from "node:fs";
import { chromium } from "playwright";
import { guideFile, GUIDES } from "../src/lib/guides/guides.ts";

const SITE = process.env.SITE ?? "http://localhost:3000";

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();

for (const guide of GUIDES.filter(({ file }) => file)) {
  for (const locale of ["ar", "en"]) {
    const path = `public${guideFile(guide, locale)}`;
    await page.goto(`${SITE}/${locale}/${guide.slug}`, { waitUntil: "networkidle" });
    // The badge `npm run dev` puts on every page.
    await page.addStyleTag({ content: "nextjs-portal { display: none }" });
    await page.pdf({ path, preferCSSPageSize: true, printBackground: true, tagged: true });
    console.log(path, `${Math.round(statSync(path).size / 1024)} KB`);
  }
}

await browser.close();
