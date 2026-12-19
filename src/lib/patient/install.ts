/**
 * "Add to home screen" for the patient web pages, and the link the
 * nutritionist's credentials message carries. No imports, so `npm test`
 * runs it as is.
 */

/** The patient sign-in page in `locale`, on this dashboard's own origin. */
export function patientWebUrl(origin: string, locale: string): string {
  return `${origin.replace(/\/+$/, "")}/${locale}/patient/login`;
}

/**
 * The web app manifest. The two colours are the brand primary and canvas
 * tokens (globals.css); a manifest takes literal values, not CSS variables.
 */
export function patientManifest(locale: string, name: string) {
  const lang = locale === "en" ? "en" : "ar";

  return {
    name,
    short_name: name,
    lang,
    dir: lang === "ar" ? "rtl" : "ltr",
    start_url: `/${lang}/patient`,
    scope: `/${lang}/patient`,
    display: "standalone",
    background_color: "#f5faf9",
    theme_color: "#028090",
    icons: [
      { src: "/patient/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/patient/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
