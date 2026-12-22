import type { MetadataRoute } from "next";
import { languageUrls, PUBLIC_PATHS, SITE_URL } from "@/lib/siteUrl";

/** The public pages in both languages; the dashboard and patient pages are private. */
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.flatMap((path) => ["ar", "en"].map((locale) => ({ url: `${SITE_URL}/${locale}${path}`, alternates: { languages: languageUrls(path) } })));
}
