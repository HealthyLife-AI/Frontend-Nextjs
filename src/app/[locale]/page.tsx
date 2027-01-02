import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ClientMessages } from "@/i18n/ClientMessages";
import { routing } from "@/i18n/routing";
import { JsonLd } from "@/components/ui/JsonLd";
import { publicPageMetadata } from "@/lib/siteUrl";
import { faqData, homeData } from "@/lib/structuredData";
import { SmoothScroll } from "@/components/home/SmoothScroll";
import { HomeHeader } from "@/components/home/HomeHeader";
import { Hero } from "@/components/home/Hero";
import { FoodLibraryMarquee } from "@/components/home/FoodLibraryMarquee";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { WhyHealthyLifeSection } from "@/components/home/WhyHealthyLifeSection";
import { ClinicalChecksSection } from "@/components/home/ClinicalChecksSection";
import { PatientAppSection } from "@/components/home/PatientAppSection";
import { BetweenVisitsSection } from "@/components/home/BetweenVisitsSection";
import { PrinciplesSection } from "@/components/home/PrinciplesSection";
import { FaqSection } from "@/components/home/FaqSection";
import { QUESTIONS } from "@/components/home/faqQuestions";
import { CtaSection } from "@/components/home/CtaSection";
import { HomeFooter } from "@/components/home/HomeFooter";

/**
 * Public marketing homepage.
 *
 * Redesigned as a product-led page in the idiom of contemporary software
 * landing pages: an aurora hero with the product itself as the visual,
 * the real food library as the "proof" strip, a scroll-driven "how it
 * works", a bento feature grid, the plan designer's clinical checks, the
 * patient's side, the follow-up loop between visits, and a dark closing
 * band. The English page is not a translation of the Arabic one: it has
 * words, foods and a phone of its own (`design-system-rules.md` §0,
 * 2027-01-02).
 *
 * Motion is the page's signature — word-by-word headline, a dashboard that
 * levels out in 3D, cursor spotlight on cards, a typing AI summary — and
 * all of it is transform/opacity only and switched off under
 * `prefers-reduced-motion` (see the "Homepage motion" block in
 * `globals.css`).
 *
 * This deliberately departs from the earlier Figma-matched layout
 * (`design-system-rules.md` §0) at the user's request; the token system,
 * logical-property rule and i18n conventions from that document still
 * apply throughout. Copy honesty is unchanged: no invented customer
 * logos, testimonials or statistics — every number on the page is
 * either illustrative mockup data (as before) or real catalog data
 * (`foodLibrary.ts`, `englishFoods.ts`).
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home.meta" });

  return publicPageMetadata(locale, "", t("title"), t("description"));
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const t = await getTranslations("home");

  return (
    <ClientMessages part="home">
      <JsonLd data={homeData(locale, { description: t("meta.description"), tagline: t("footer.tagline"), email: t("footer.email") })} />
      <JsonLd data={faqData(QUESTIONS.map(({ questionKey, answerKey }) => ({ question: t(`faq.${questionKey}`), answer: t(`faq.${answerKey}`) })))} />
      <div className="flex min-h-screen flex-col bg-canvas">
        <noscript>
          <style
            dangerouslySetInnerHTML={{
              __html:
                "[data-reveal]{opacity:1!important;transform:none!important;filter:none!important}",
            }}
          />
        </noscript>
        <SmoothScroll />
        <HomeHeader />
        <main>
          <Hero />
          <FoodLibraryMarquee />
          <HowItWorksSection />
          <WhyHealthyLifeSection />
          <ClinicalChecksSection />
          <PatientAppSection />
          <BetweenVisitsSection />
          <PrinciplesSection />
          <FaqSection />
          <CtaSection />
        </main>
        <HomeFooter />
      </div>
    </ClientMessages>
  );
}
