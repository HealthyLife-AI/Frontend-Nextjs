import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ArrowUpRight, Mail } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { HomeFooter } from "@/components/home/HomeFooter";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { ClientMessages } from "@/i18n/ClientMessages";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { PUBLIC_PAGES, publicPageMetadata } from "@/lib/siteUrl";
import { aboutData, founderUrl, INSTAGRAM_URL, pageData } from "@/lib/structuredData";

type Props = { params: Promise<{ locale: string }> };

const PATH = "/about";
const LINK = "font-bold text-mkt-teal-deep underline underline-offset-4 hover:text-primary";

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });

  return publicPageMetadata(locale, PATH, t("metaTitle"), t("metaDescription"), "about");
}

/**
 * Who is behind HealthyLife: what a nutritionist asks before trusting it with
 * clients' records, and what a search engine needs to tell it from other
 * products with the same name. Every line is something already public.
 */
export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations("about");
  const tFooter = await getTranslations("home.footer");
  const tShell = await getTranslations("guides.shell");
  const email = tFooter("email");
  const updated = PUBLIC_PAGES.find(({ path }) => path === PATH)!.updated;

  return (
    <ClientMessages part="legal">
      <JsonLd data={pageData(locale, PATH, t("title"))} />
      <JsonLd data={aboutData({ locale, path: PATH, title: t("metaTitle"), description: t("metaDescription"), updated, picture: "about", tagline: tFooter("tagline"), email })} />
      <div className="flex min-h-screen flex-col bg-canvas">
        <PublicHeader />

        <main className="flex-1">
          <div className="border-b border-divider bg-mkt-mint-bg">
            <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
              <h1 className="text-3xl font-extrabold leading-tight text-ink sm:text-5xl sm:leading-[1.2]">{t("title")}</h1>
              <p className="mt-5 max-w-3xl text-pretty text-lg leading-relaxed text-mkt-body">{t("intro")}</p>
            </div>
          </div>

          <div className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-12 sm:px-6 lg:py-16">
            <Section title={t("story.title")}>
              <p>{t("story.body")}</p>
            </Section>

            <Section title={t("team.title")}>
              <p>
                {t.rich("team.body", {
                  link: (name) => (
                    <a href={founderUrl(locale)} target="_blank" rel="noopener" className={LINK}>
                      {name}
                    </a>
                  ),
                })}
              </p>
            </Section>

            <Section title={t("promises.title")}>
              <ul className="flex list-disc flex-col gap-3 ps-6 marker:text-mkt-emerald">
                {(t.raw("promises.items") as string[]).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Section>

            <Section title={t("limits.title")}>
              <p>{t("limits.body")}</p>
            </Section>

            <Section title={t("contact.title")}>
              <p>{t("contact.body")}</p>
              <ul className="mt-4 flex flex-col gap-3">
                <li>
                  <a href={`mailto:${email}`} className={`inline-flex items-center gap-2 ${LINK}`}>
                    <Mail size={18} strokeWidth={1.75} />
                    <span dir="ltr">{email}</span>
                  </a>
                </li>
                <li>
                  <a href={INSTAGRAM_URL} target="_blank" rel="noopener" className={`inline-flex items-center gap-2 ${LINK}`}>
                    <ArrowUpRight size={18} strokeWidth={1.75} className="rtl:-scale-x-100" />
                    {t("contact.instagram")}
                  </a>
                </li>
              </ul>
            </Section>

            <section className="rounded-panel bg-mkt-dark-bg px-6 py-8 text-white sm:px-10">
              <h2 className="text-2xl font-extrabold">{tShell("ctaTitle")}</h2>
              <p className="mt-2 max-w-2xl leading-relaxed text-mkt-dark-muted">{tShell("ctaBody")}</p>
              <Link href="/register" className="mt-5 inline-flex h-12 items-center rounded-full bg-white px-6 font-bold text-mkt-teal-deep transition-transform hover:-translate-y-0.5">
                {tShell("cta")}
              </Link>
            </section>
          </div>
        </main>
        <HomeFooter home={`/${locale}`} />
      </div>
    </ClientMessages>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="max-w-3xl text-pretty text-lg leading-relaxed text-ink-soft">
      <h2 className="mb-3 text-2xl font-extrabold text-ink">{title}</h2>
      {children}
    </section>
  );
}
