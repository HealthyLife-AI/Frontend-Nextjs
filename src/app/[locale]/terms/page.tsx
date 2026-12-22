import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { localeDirections, routing, type Locale } from "@/i18n/routing";
import { publicPageMetadata } from "@/lib/siteUrl";
import { LegalPage } from "@/components/legal/LegalPage";
import { PolicyMarkdown } from "@/components/legal/PolicyMarkdown";
import { formatTermsDate, loadTerms } from "@/lib/legal/privacy";

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal.terms" });

  return publicPageMetadata(locale, "/terms", t("title"), t("metaDescription"));
}

/**
 * L-01 / FE-01: the public terms of service the sign-up form refers to. The text is the
 * Markdown in content/legal/terms.{ar,en}.md, rendered statically per locale like the privacy
 * policy; the "last updated" date comes from TERMS_LAST_UPDATED (src/lib/legal/privacy.ts).
 */
export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const t = await getTranslations("legal.terms");
  const source = await loadTerms(locale);
  const other: Locale = locale === "ar" ? "en" : "ar";

  return (
    <LegalPage title={t("title")}>
      <div dir={localeDirections[locale]} lang={locale} className="-mt-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-divider pb-5 text-sm">
          <p className="font-semibold text-ink-muted">{t("lastUpdated", { date: formatTermsDate(locale) })}</p>
          <Link href="/terms" locale={other} lang={other} hrefLang={other} className="font-bold text-mkt-teal-deep hover:text-primary">
            {t("switchLanguage")}
          </Link>
        </div>

        <PolicyMarkdown source={source} className="mt-6 min-w-0" />
      </div>
    </LegalPage>
  );
}
