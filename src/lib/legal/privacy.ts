import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Locale } from "@/i18n/routing";
import { formatDay } from "@/lib/format/date";
import { PRIVACY_LAST_UPDATED, TERMS_LAST_UPDATED } from "@/lib/legal/versions";

const FILES: Record<Locale, string> = { ar: "privacy.ar.md", en: "privacy.en.md" };

/** "29 أكتوبر 2026" / "29 October 2026". */
export function formatPrivacyDate(locale: Locale): string {
  return formatDay(PRIVACY_LAST_UPDATED, locale);
}

/**
 * The policy as Markdown for a locale, read at build time (the page is static).
 *
 * The file's own title and anything between it and the first section (a date or byline
 * line) are dropped: the page renders its own title and the "last updated" line from
 * PRIVACY_LAST_UPDATED, so the date lives in one place. The wording of the policy itself is
 * never touched.
 */
export async function loadPrivacyPolicy(locale: Locale): Promise<string> {
  return loadLegalMarkdown(FILES[locale]);
}

export { TERMS_LAST_UPDATED };

/** "16 ديسمبر 2026" / "16 December 2026". */
export function formatTermsDate(locale: Locale): string {
  return formatDay(TERMS_LAST_UPDATED, locale);
}

/** The terms of service as Markdown for a locale, read the same way as the policy. */
export async function loadTerms(locale: Locale): Promise<string> {
  return loadLegalMarkdown(locale === "ar" ? "terms.ar.md" : "terms.en.md");
}

async function loadLegalMarkdown(file: string): Promise<string> {
  const raw = await readFile(path.join(process.cwd(), "content", "legal", file), "utf-8");
  const text = raw.replace(/\r\n/g, "\n");
  const firstSection = text.search(/^## /m);

  return firstSection === -1 ? text : text.slice(firstSection);
}
