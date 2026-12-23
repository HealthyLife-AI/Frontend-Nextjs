import Image from "next/image";
import { ArrowUpRight, Check } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { DishTables } from "@/components/guides/DishTables";
import { HomeFooter } from "@/components/home/HomeFooter";
import { JsonLd } from "@/components/ui/JsonLd";
import { ClientMessages } from "@/i18n/ClientMessages";
import { Link } from "@/i18n/navigation";
import { GUIDES, type Guide, type GuideQuestion, type GuideSection } from "@/lib/guides/guides";
import { faqData, pageData } from "@/lib/structuredData";

const CTA = "inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-br from-primary to-mkt-teal-deep px-6 font-bold text-white shadow-brand transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

/**
 * One public guide, in the homepage's colours but still: a title, the calorie
 * tables where the guide has them, its sections, its questions, and a way to
 * start. Everything is in the page's HTML, answers included, and nothing here
 * runs in the browser.
 */
export async function GuidePage({ guide, locale }: { guide: Guide; locale: string }) {
  const t = await getTranslations(`guides.${guide.key}`);
  const tShell = await getTranslations("guides.shell");
  const tGuides = await getTranslations("guides");
  const tNav = await getTranslations("home.nav");
  const tCommon = await getTranslations("common");
  const sections = t.raw("sections") as GuideSection[];
  const questions = t.raw("faq") as GuideQuestion[];

  return (
    <ClientMessages part="legal">
      <JsonLd data={pageData(locale, `/${guide.slug}`, t("title"))} />
      <JsonLd data={faqData(questions.map(({ q, a }) => ({ question: q, answer: a })))} />
      <div className="flex min-h-screen flex-col bg-canvas">
        <header className="border-b border-border/70 bg-card">
          <div className="mx-auto flex h-18 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
            <Link href="/" className="flex items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
              <Image src="/home/logo.webp" alt={tCommon("brandFull")} width={128} height={64} loading="eager" className="h-auto w-28" />
            </Link>
            <div className="flex items-center gap-1">
              <Link href="/login" className="inline-flex h-10 items-center rounded-full px-3 text-sm font-semibold text-mkt-teal-deep hover:bg-mkt-teal-deep/[0.08]">
                {tNav("signIn")}
              </Link>
              <Link href="/register" className="inline-flex h-10 items-center rounded-full bg-gradient-to-br from-primary to-mkt-teal-deep px-4 text-sm font-bold text-white">
                {tShell("cta")}
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1">
          <div className="border-b border-divider bg-mkt-mint-bg">
            <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
              {guide.key !== "calories" && <p className="mb-3 text-sm font-bold text-mkt-emerald-deep">{tShell("eyebrow")}</p>}
              <h1 className="max-w-3xl text-balance text-3xl font-extrabold leading-tight text-ink sm:text-5xl sm:leading-[1.2]">{t("title")}</h1>
              <p className="mt-5 max-w-3xl text-pretty text-lg leading-relaxed text-mkt-body">{t("intro")}</p>
              {guide.key !== "calories" && (
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link href="/register" className={CTA}>
                    {tShell("cta")}
                    <ArrowUpRight size={18} strokeWidth={2} className="rtl:-scale-x-100" />
                  </Link>
                  <Link href="/#how-it-works" className="inline-flex h-12 items-center rounded-full border border-ink/10 bg-card px-6 font-semibold text-mkt-teal-deep hover:border-primary/40">
                    {tShell("home")}
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-12 sm:px-6 lg:py-16">
            {guide.key === "calories" && <DishTables locale={locale} />}

            {sections.map((section) => (
              <section key={section.title} className="max-w-3xl">
                <h2 className="text-2xl font-extrabold text-ink">{section.title}</h2>
                {section.body && <p className="mt-3 text-pretty text-lg leading-relaxed text-ink-soft">{section.body}</p>}
                {section.items && <Items items={section.items} ordered={section.ordered} />}
              </section>
            ))}

            <section className="max-w-3xl">
              <h2 className="text-2xl font-extrabold text-ink">{tShell("faqTitle")}</h2>
              <div className="mt-4 flex flex-col gap-3">
                {questions.map(({ q, a }) => (
                  <div key={q} className="rounded-panel border border-border bg-card p-5">
                    <h3 className="text-lg font-bold text-ink">{q}</h3>
                    <p className="mt-2 text-pretty leading-relaxed text-ink-soft">{a}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-panel bg-mkt-dark-bg px-6 py-8 text-white sm:px-10">
              <h2 className="text-2xl font-extrabold">{tShell(guide.key === "calories" ? "ctaTitleCalories" : "ctaTitle")}</h2>
              <p className="mt-2 max-w-2xl leading-relaxed text-mkt-dark-muted">{tShell("ctaBody")}</p>
              <Link href="/register" className="mt-5 inline-flex h-12 items-center rounded-full bg-white px-6 font-bold text-mkt-teal-deep transition-transform hover:-translate-y-0.5">
                {tShell("cta")}
              </Link>
            </section>

            <nav aria-label={tShell("relatedTitle")}>
              <h2 className="text-lg font-bold text-ink">{tShell("relatedTitle")}</h2>
              <ul className="mt-3 flex flex-wrap gap-3">
                {GUIDES.filter((other) => other.slug !== guide.slug).map((other) => (
                  <li key={other.slug}>
                    <Link href={`/${other.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-5 font-semibold text-mkt-teal-deep hover:border-primary/40">
                      {tGuides(`${other.key}.link`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </main>
        <HomeFooter home={`/${locale}`} />
      </div>
    </ClientMessages>
  );
}

function Items({ items, ordered }: { items: string[]; ordered?: boolean }) {
  const List = ordered ? "ol" : "ul";

  return (
    <List className="mt-4 flex flex-col gap-3">
      {items.map((item, i) => (
        <li key={item} className="flex gap-3 text-lg leading-relaxed text-ink-soft">
          <span aria-hidden="true" className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mkt-mint-bg text-sm font-bold text-mkt-emerald-deep">
            {ordered ? i + 1 : <Check size={16} strokeWidth={2} />}
          </span>
          <span>{item}</span>
        </li>
      ))}
    </List>
  );
}
