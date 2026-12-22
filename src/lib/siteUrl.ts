/**
 * The site's public address: links sent to patients, canonical and Open Graph
 * URLs, the sitemap. No imports, so next.config.ts and `npm test` use it as is.
 */
const PRODUCTION = "https://healthylifecoach.app";

export function siteUrl(configured: string | undefined): string {
  return (configured?.trim() || PRODUCTION).replace(/\/+$/, "");
}

export const SITE_URL = siteUrl(process.env.NEXT_PUBLIC_SITE_URL);

/** The pages search engines may list, in both languages. */
export const PUBLIC_PATHS = ["", "/privacy", "/terms", "/account-deletion"] as const;

export function languageUrls(path: string) {
  return { ar: `${SITE_URL}/ar${path}`, en: `${SITE_URL}/en${path}`, "x-default": `${SITE_URL}/ar${path}` };
}

/** Title, canonical address, language versions and link preview of one public page. */
export function publicPageMetadata(locale: string, path: (typeof PUBLIC_PATHS)[number], title: string, description?: string) {
  const url = `${SITE_URL}/${locale}${path}`;

  return {
    title,
    ...(description ? { description } : {}),
    alternates: { canonical: url, languages: languageUrls(path) },
    openGraph: { type: "website" as const, siteName: "HealthyLife AI", locale: locale === "ar" ? "ar_AR" : "en_US", url, title, ...(description ? { description } : {}) },
  };
}

/**
 * The first address, still in messages patients were sent. Only this exact host
 * moves, so preview deployments keep working. `/api` and `/_next` stay: a tab
 * left open on the old address would lose its session and its scripts.
 */
export const OLD_DOMAIN_REDIRECT = {
  source: "/:path((?!api/|_next/).*)",
  has: [{ type: "host" as const, value: "frontend-nextjs-phi-ten.vercel.app" }],
  destination: `${PRODUCTION}/:path`,
  permanent: true,
};
