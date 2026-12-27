import Image from "next/image";
import { ArrowUpRight, Check, FileText } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { DishTables } from "@/components/guides/DishTables";
import { IntakeForm } from "@/components/guides/IntakeForm";
import { HomeFooter } from "@/components/home/HomeFooter";
import { VideoPlayer, videoLength } from "@/components/howItWorks/VideoPlayer";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { ClientMessages } from "@/i18n/ClientMessages";
import { Link } from "@/i18n/navigation";
import { formatDay } from "@/lib/format/date";
import { guideFile, GUIDES, type Guide, type GuideQuestion, type GuideSection } from "@/lib/guides/guides";
import { VIDEOS } from "@/lib/howItWorks/media";
import { SITE_URL } from "@/lib/siteUrl";
import { faqData, pageData, videoData } from "@/lib/structuredData";

const CTA = "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-primary to-mkt-teal-deep px-6 font-bold text-white shadow-brand transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";
const SECOND = "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-ink/10 bg-card px-6 font-semibold text-mkt-teal-deep hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** The sheet of a guide on A4: narrower margins and smaller type than a printed meal plan, so it takes two pages. */
const SHEET_PRINT = "@page { margin: 10mm 12mm 13mm } @media print { html { font-size: 13px } }";

/**
 * One public guide, in the homepage's colours but still: a title, the sheet to
 * print or the short video where the guide has one, its sections, its questions,
 * and a way to start. Everything is in the page's HTML, answers included, and
 * nothing here runs in the browser. A guide with a sheet prints as that sheet
 * alone; its PDF is made the same way (scripts/guide-files.ts).
 */
export async function GuidePage({ guide, locale }: { guide: Guide; locale: string }) {
  const t = await getTranslations(`guides.${guide.key}`);
  const tShell = await getTranslations("guides.shell");
  const tGuides = await getTranslations("guides");
  const sections = t.raw("sections") as GuideSection[];
  const questions = t.raw("faq") as GuideQuestion[];
  const video = VIDEOS.find(({ id, src }) => src && id === guide.video);
  const path = `/${guide.slug}`;
  const forNutritionists = guide.key !== "calories";
  const offSheet = guide.file ? "print:hidden" : "";

  const film = video && (
    <figure className="max-w-3xl overflow-hidden rounded-panel border border-border bg-card shadow-card print:hidden">
      <VideoPlayer video={video} label={t("video.title")} />
      <figcaption className="flex items-start justify-between gap-4 p-5">
        <span>
          <span className="block text-lg font-bold text-ink">{t("video.title")}</span>
          <span className="mt-1 block text-pretty leading-relaxed text-ink-soft">{t("video.body")}</span>
        </span>
        <span className="shrink-0 pt-1 text-end text-sm tabular-nums text-ink-muted">
          <span dir="ltr">{videoLength(video)}</span>
          {locale !== "ar" && <span className="block">{tShell("videoArabic")}</span>}
        </span>
      </figcaption>
    </figure>
  );

  return (
    <ClientMessages part="legal">
      <JsonLd data={pageData(locale, path, t("title"))} />
      <JsonLd
        data={faqData(
          questions.map(({ q, a }) => ({ question: q, answer: a })),
          { locale, path, title: t("title"), description: t("metaDescription"), updated: guide.updated, picture: guide.slug },
        )}
      />
      {video && <JsonLd data={videoData(video, t("video.title"), t("video.body"))} />}
      {guide.file && <style>{SHEET_PRINT}</style>}
      <div className="flex min-h-screen flex-col bg-canvas print:block print:bg-transparent">
        <PublicHeader />

        <main className="flex-1">
          <div className={`border-b border-divider bg-mkt-mint-bg ${offSheet}`}>
            <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
              {forNutritionists && <p className="mb-3 text-sm font-bold text-mkt-emerald-deep">{tShell("eyebrow")}</p>}
              <h1 className="max-w-3xl text-balance text-3xl font-extrabold leading-tight text-ink sm:text-5xl sm:leading-[1.2]">{t("title")}</h1>
              <p className="mt-5 max-w-3xl text-pretty text-lg leading-relaxed text-mkt-body">{t("intro")}</p>
              {guide.file ? (
                <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
                  <PdfLinks guide={guide} locale={locale} />
                  <p className="text-sm leading-relaxed text-ink-soft">
                    <span className="block font-bold text-ink">{t("file.title")}</span>
                    {t("file.body")}
                  </p>
                </div>
              ) : (
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link href="/register" className={CTA}>
                    {tShell("cta")}
                    <ArrowUpRight size={18} strokeWidth={2} className="rtl:-scale-x-100" />
                  </Link>
                  <Link href="/#how-it-works" className={SECOND}>
                    {tShell("home")}
                  </Link>
                </div>
              )}
              <p className="mt-6 text-sm text-ink-muted">
                <time dateTime={guide.updated}>{tShell("updated", { date: formatDay(guide.updated, locale) })}</time>
              </p>
            </div>
          </div>

          <div className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-12 sm:px-6 lg:py-16 print:block print:max-w-none print:p-0">
            {guide.key === "calories" && (
              <>
                <header className="mb-4 hidden items-center justify-between gap-6 print:flex">
                  <span>
                    <span className="block text-2xl font-extrabold text-ink">{t("title")}</span>
                    <span className="mt-1 block font-semibold text-ink-soft">{t("file.per")}</span>
                  </span>
                  <Image src="/home/logo.webp" alt="" width={128} height={64} loading="eager" className="h-auto w-28 shrink-0" />
                </header>
                <DishTables locale={locale} />
                <p className="mt-3 hidden text-sm text-ink-soft print:block">
                  {t("file.note")} <a href={`${SITE_URL}/${locale}`} dir="ltr">{new URL(SITE_URL).host}</a>
                </p>
              </>
            )}

            {guide.key === "intake" && (
              <section aria-labelledby="preview" className="print:contents">
                <h2 id="preview" className="mb-4 text-2xl font-extrabold text-ink print:hidden">{t("preview")}</h2>
                <div className="relative max-h-[40rem] overflow-hidden print:max-h-none print:overflow-visible">
                  <IntakeForm />
                  <div className="absolute inset-x-0 bottom-0 flex h-64 flex-wrap content-end justify-center gap-3 bg-gradient-to-t from-canvas from-45% to-transparent pb-1 print:hidden">
                    <PdfLinks guide={guide} locale={locale} />
                  </div>
                </div>
              </section>
            )}

            {!guide.file && film}

            {sections.map((section) => (
              <section key={section.title} className={`max-w-3xl ${offSheet}`}>
                <h2 className="text-2xl font-extrabold text-ink">{section.title}</h2>
                {section.body && <p className="mt-3 text-pretty text-lg leading-relaxed text-ink-soft">{section.body}</p>}
                {section.items && <Items items={section.items} ordered={section.ordered} />}
                {section.picture && guide.picture && (
                  <figure className="mt-6">
                    <Image
                      src={`/guides/${guide.slug}.webp`}
                      alt={section.picture.alt}
                      {...guide.picture}
                      sizes="(min-width: 768px) 768px, 100vw"
                      className="h-auto w-full rounded-panel border border-border bg-card"
                    />
                    <figcaption className="mt-3 text-sm text-ink-muted">{section.picture.caption}</figcaption>
                  </figure>
                )}
              </section>
            ))}

            {guide.file && film}

            <section className={`max-w-3xl ${offSheet}`}>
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

            <section className="rounded-panel bg-mkt-dark-bg px-6 py-8 text-white sm:px-10 print:hidden">
              <h2 className="text-2xl font-extrabold">{tShell(forNutritionists ? "ctaTitle" : "ctaTitleCalories")}</h2>
              <p className="mt-2 max-w-2xl leading-relaxed text-mkt-dark-muted">{tShell("ctaBody")}</p>
              <Link href="/register" className="mt-5 inline-flex h-12 items-center rounded-full bg-white px-6 font-bold text-mkt-teal-deep transition-transform hover:-translate-y-0.5">
                {tShell("cta")}
              </Link>
            </section>

            <nav aria-label={tShell("relatedTitle")} className="print:hidden">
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
        <div className="print:hidden">
          <HomeFooter home={`/${locale}`} />
        </div>
      </div>
    </ClientMessages>
  );
}

/** The sheet as a PDF: this page's language first, then the other one. */
async function PdfLinks({ guide, locale }: { guide: Guide; locale: string }) {
  const t = await getTranslations("guides.shell.openPdf");
  const other = locale === "ar" ? "en" : "ar";

  return (
    <>
      <a href={guideFile(guide, locale)} className={CTA}>
        <FileText size={18} strokeWidth={2} />
        {t(locale as "ar" | "en")}
      </a>
      <a href={guideFile(guide, other)} hrefLang={other} className={SECOND}>
        {t(other)}
      </a>
    </>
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
