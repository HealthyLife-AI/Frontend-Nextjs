import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { GuidePage } from "@/components/guides/GuidePage";
import { routing } from "@/i18n/routing";
import { GUIDES } from "@/lib/guides/guides";
import { publicPageMetadata } from "@/lib/siteUrl";

type Props = { params: Promise<{ locale: string; guide: string }> };

// Only the guides exist here; any other address is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => GUIDES.map(({ slug }) => ({ locale, guide: slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, guide: slug } = await params;
  const guide = GUIDES.find((item) => item.slug === slug);
  if (!guide) notFound();
  const t = await getTranslations({ locale, namespace: `guides.${guide.key}` });

  return publicPageMetadata(locale, `/${slug}`, t(t.has("metaTitle") ? "metaTitle" : "title"), t("metaDescription"), slug);
}

/** The public guides: pages that answer what nutritionists and their clients search for. */
export default async function GuideRoute({ params }: Props) {
  const { locale, guide: slug } = await params;
  const guide = GUIDES.find((item) => item.slug === slug);
  if (!guide || !hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return <GuidePage guide={guide} locale={locale} />;
}
