import type { MetadataRoute } from "next";
import { languageUrls, PUBLIC_PAGES, SITE_URL } from "@/lib/siteUrl";

/** The public pages in both languages; the dashboard and patient pages are private. */
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.flatMap(({ path, updated, english = updated }) =>
    ["ar", "en"].map((locale) => ({ url: `${SITE_URL}/${locale}${path}`, lastModified: locale === "en" ? english : updated, alternates: { languages: languageUrls(path) } })),
  );
}
