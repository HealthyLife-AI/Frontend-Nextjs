import type { VideoSlot } from "./howItWorks/media.ts";
import { previewPicture, SITE_URL } from "./siteUrl.ts";

/**
 * Structured data (schema.org) for search engines. Only what the pages already
 * say: no ratings, reviews or prices, which there are none to show.
 */
const NAME = "HealthyLife AI";
const ORGANIZATION = `${SITE_URL}/#organization`;
const WEBSITE = `${SITE_URL}/#website`;

/** Our own pages elsewhere: linked in the footer, and named here so search engines know they are ours. */
export const INSTAGRAM_URL = "https://www.instagram.com/healthylife.nutritionist1/";

/** The founder's own site names this company; naming him back lets search engines confirm both. */
const FOUNDER_URL = "https://abdalaziz-almufti.is-a.dev/";
const FOUNDER = { "@type": "Person", "@id": `${FOUNDER_URL}#person`, name: "Abdalaziz Almufti", alternateName: "عبدالعزيز المفتي", url: FOUNDER_URL };

/** His site in the reader's language. */
export function founderUrl(locale: string): string {
  return locale === "ar" ? `${FOUNDER_URL}ar` : FOUNDER_URL;
}

export type CompanyText = { tagline: string; email: string };

function organization({ tagline, email }: CompanyText) {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION,
    name: NAME,
    alternateName: "HealthyLife",
    url: SITE_URL,
    logo: `${SITE_URL}/home/logo.png`,
    email,
    description: tagline,
    founder: FOUNDER,
    sameAs: [INSTAGRAM_URL],
  };
}

export function homeData(locale: string, text: CompanyText & { description: string }) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization(text),
      { "@type": "WebSite", "@id": WEBSITE, name: NAME, alternateName: ["HealthyLife", "healthylifecoach.app"], url: SITE_URL, inLanguage: ["ar", "en"], publisher: { "@id": ORGANIZATION } },
      {
        "@type": "SoftwareApplication",
        name: NAME,
        url: `${SITE_URL}/${locale}`,
        applicationCategory: "HealthApplication",
        operatingSystem: "Web",
        inLanguage: ["ar", "en"],
        description: text.description,
        publisher: { "@id": ORGANIZATION },
      },
    ],
  };
}

/** What a page says about itself: its address, its texts, and the day it last changed. */
export type PageText = { locale: string; path: string; title: string; description: string; updated: string; picture?: string };

function page({ locale, path, title, description, updated, picture }: PageText) {
  return {
    url: `${SITE_URL}/${locale}${path}`,
    name: title,
    description,
    inLanguage: locale,
    dateModified: updated,
    image: previewPicture(locale, picture),
    isPartOf: { "@id": WEBSITE },
    publisher: { "@id": ORGANIZATION },
  };
}

export function aboutData(text: PageText & CompanyText) {
  return {
    "@context": "https://schema.org",
    "@graph": [organization(text), { "@type": "AboutPage", ...page(text), mainEntity: { "@id": ORGANIZATION } }],
  };
}

export type Question = { question: string; answer: string };

/** The questions of a page. A guide is mostly its questions, so it also describes itself here. */
export function faqData(questions: Question[], about?: PageText) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    ...(about ? page(about) : {}),
    mainEntity: questions.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })),
  };
}

/** A video on a public page. All of ours are spoken in Arabic, on the English pages too. */
export function videoData(video: VideoSlot, name: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name,
    description,
    inLanguage: "ar",
    thumbnailUrl: `${SITE_URL}${video.poster}`,
    contentUrl: `${SITE_URL}${video.src}`,
    uploadDate: `${video.added}T00:00:00Z`,
    duration: `PT${Math.floor(video.seconds / 60)}M${video.seconds % 60}S`,
    publisher: { "@id": ORGANIZATION },
  };
}

export function pageData(locale: string, path: string, title: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: NAME, item: `${SITE_URL}/${locale}` },
      { "@type": "ListItem", position: 2, name: title, item: `${SITE_URL}/${locale}${path}` },
    ],
  };
}

/** Safe inside a script tag: "<" is escaped. */
export function jsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
