import { SITE_URL } from "./siteUrl.ts";

/**
 * Structured data (schema.org) for search engines. Only what the pages already
 * say: no ratings, reviews or prices, which there are none to show.
 */
const NAME = "HealthyLife AI";
const ORGANIZATION = `${SITE_URL}/#organization`;

export function homeData(locale: string, text: { description: string; tagline: string; email: string }) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": ORGANIZATION, name: NAME, alternateName: "HealthyLife", url: SITE_URL, logo: `${SITE_URL}/home/logo.png`, email: text.email, description: text.tagline },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: NAME, alternateName: ["HealthyLife", "healthylifecoach.app"], url: SITE_URL, inLanguage: ["ar", "en"], publisher: { "@id": ORGANIZATION } },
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

export type Question = { question: string; answer: string };

export function faqData(questions: Question[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })),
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
