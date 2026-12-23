import { GUIDES } from "./guides/guides.ts";

/**
 * The site's public address: links sent to patients, canonical and Open Graph
 * URLs, the sitemap. Relative imports only, so next.config.ts and `npm test` use it as is.
 */
const PRODUCTION = "https://healthylifecoach.app";

export function siteUrl(configured: string | undefined): string {
  return (configured?.trim() || PRODUCTION).replace(/\/+$/, "");
}

export const SITE_URL = siteUrl(process.env.NEXT_PUBLIC_SITE_URL);

/** The pages search engines may list, in both languages. */
export const PUBLIC_PATHS = ["", ...GUIDES.map(({ slug }) => `/${slug}`), "/privacy", "/terms", "/account-deletion"];

export function languageUrls(path: string) {
  return { ar: `${SITE_URL}/ar${path}`, en: `${SITE_URL}/en${path}`, "x-default": `${SITE_URL}/ar${path}` };
}

const BRAND = "HealthyLife AI";

/** Title, canonical address, language versions and link preview of one public page. */
export function publicPageMetadata(locale: string, path: `/${string}` | "", name: string, description?: string) {
  const url = `${SITE_URL}/${locale}${path}`;
  const title = name.includes(BRAND) ? name : `${name} | ${BRAND}`;
  const text = { title, ...(description ? { description } : {}) };
  const image = { url: `${SITE_URL}/og/${locale}.jpg`, width: 1200, height: 630, alt: title };

  return {
    ...text,
    alternates: { canonical: url, languages: languageUrls(path) },
    openGraph: { type: "website" as const, siteName: BRAND, locale: locale === "ar" ? "ar_AR" : "en_US", url, ...text, images: [image] },
    twitter: { card: "summary_large_image" as const, ...text, images: [image.url] },
  };
}

/** Pages that open only with an account or a link from an email. */
export const PRIVATE_PAGE = { robots: { index: false, follow: false } };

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
