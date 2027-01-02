import { GUIDES } from "./guides/guides.ts";
import { PRIVACY_LAST_UPDATED, TERMS_LAST_UPDATED } from "./legal/versions.ts";

/**
 * The site's public address: links sent to patients, canonical and Open Graph
 * URLs, the sitemap. Relative imports only, so next.config.ts and `npm test` use it as is.
 */
const PRODUCTION = "https://healthylifecoach.app";

export function siteUrl(configured: string | undefined): string {
  return (configured?.trim() || PRODUCTION).replace(/\/+$/, "");
}

export const SITE_URL = siteUrl(process.env.NEXT_PUBLIC_SITE_URL);

/**
 * The pages search engines may list, in both languages, and the day the content of
 * each last changed (`english` when that page alone changed later). The sitemap repeats
 * these dates, and search engines only trust them while they are true: change one when
 * the page changes, not on every release.
 */
export const PUBLIC_PAGES: readonly { path: string; updated: string; english?: string }[] = [
  { path: "", updated: "2026-12-27", english: "2027-01-02" },
  ...GUIDES.map(({ slug, updated }) => ({ path: `/${slug}`, updated })),
  { path: "/about", updated: "2026-12-27" },
  { path: "/privacy", updated: PRIVACY_LAST_UPDATED },
  { path: "/terms", updated: TERMS_LAST_UPDATED },
  { path: "/account-deletion", updated: "2026-12-23" },
];

/** `x-default`: the page for searchers in any other language, the same as their first visit (proxy.ts). */
export function languageUrls(path: string) {
  return { ar: `${SITE_URL}/ar${path}`, en: `${SITE_URL}/en${path}`, "x-default": `${SITE_URL}/en${path}` };
}

const BRAND = "HealthyLife AI";

export function previewPicture(locale: string, picture?: string): string {
  return `${SITE_URL}/og/${picture ? `${picture}-` : ""}${locale}.jpg`;
}

/**
 * Title, canonical address, language versions and link preview of one public page.
 * `picture` names the page's own preview picture (public/og/<picture>-<locale>.jpg);
 * without it the link shows the site's.
 */
export function publicPageMetadata(locale: string, path: `/${string}` | "", name: string, description?: string, picture?: string) {
  const url = `${SITE_URL}/${locale}${path}`;
  const title = name.includes(BRAND) ? name : `${name} | ${BRAND}`;
  const text = { title, ...(description ? { description } : {}) };
  const image = { url: previewPicture(locale, picture), width: 1200, height: 630, alt: title };

  return {
    ...text,
    alternates: { canonical: url, languages: languageUrls(path) },
    openGraph: { type: "website" as const, siteName: BRAND, locale: locale === "ar" ? "ar_AR" : "en_GB", url, ...text, images: [image] },
    twitter: { card: "summary_large_image" as const, ...text, images: [image.url] },
  };
}

/** Pages that open only with an account or a link from an email. */
export const PRIVATE_PAGE = { robots: { index: false, follow: false } };

/**
 * The first address, still in messages patients were sent. Only this exact host
 * moves, so preview deployments keep working. `/api` and `/_next` stay: a tab
 * left open on the old address would lose its session and its scripts. Google's
 * ownership file stays too: Search Console follows no redirect to another site.
 */
export const OLD_DOMAIN_REDIRECT = {
  source: "/:path((?!api/|_next/|google).*)",
  has: [{ type: "host" as const, value: "frontend-nextjs-phi-ten.vercel.app" }],
  destination: `${PRODUCTION}/:path`,
  permanent: true,
};
