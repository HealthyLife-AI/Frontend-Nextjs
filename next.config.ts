import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { OLD_DOMAIN_REDIRECT } from "./src/lib/siteUrl";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"] },
  redirects: async () => [OLD_DOMAIN_REDIRECT],
  // Files in public/ are otherwise asked for again on every visit. A day, then
  // the stored copy is shown while a changed one is fetched for the next visit.
  headers: async () => [
    ...["/home/:file*", "/patient/:file(.*\\.png)"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
    })),
    // Large and never edited in place (see lib/howItWorks/media.ts).
    { source: "/how-it-works/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
  ],
};

export default withNextIntl(nextConfig);
