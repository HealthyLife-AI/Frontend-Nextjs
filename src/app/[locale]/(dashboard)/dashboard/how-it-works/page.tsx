import { CirclePlay } from "lucide-react";
import { useTranslations } from "next-intl";
import { PageContainer } from "@/components/layout/PageContainer";
import { DIAGRAM, VIDEOS } from "@/lib/howItWorks/media";

const FLOW = ["addPatient", "designPlan", "sendCredentials", "patientLogs", "followUp"] as const;

/**
 * First-run help: three short videos and one diagram of the whole flow,
 * from adding a patient to following up. Media slots are filled in
 * `lib/howItWorks/media.ts`; until then each shows a placeholder.
 */
export default function HowItWorksPage() {
  const t = useTranslations("howItWorks");

  return (
    <PageContainer variant="list">
      <header>
        <h1 className="text-2xl font-bold text-ink">{t("title")}</h1>
        <p className="mt-1 text-sm text-ink-muted">{t("subtitle")}</p>
      </header>

      <section aria-labelledby="flow-title" className="rounded-panel border border-border/70 bg-card p-5 shadow-panel">
        <h2 id="flow-title" className="text-base font-bold text-ink">
          {t("flowTitle")}
        </h2>
        {DIAGRAM.src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={DIAGRAM.src} alt={t("flowAlt")} className="mt-4 w-full rounded-field" />
        )}
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {FLOW.map((step, index) => (
            <li key={step} className="flex gap-3 rounded-field bg-canvas p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                {index + 1}
              </span>
              <span className="text-sm leading-relaxed text-ink">{t(`flow.${step}`)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="videos-title" className="flex flex-col gap-3">
        <h2 id="videos-title" className="text-base font-bold text-ink">
          {t("videosTitle")}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {VIDEOS.map((video) => (
            <figure key={video.id} className="overflow-hidden rounded-panel border border-border/70 bg-card shadow-panel">
              {video.src ? (
                <video
                  controls
                  playsInline
                  // Nothing but the cover is downloaded until she presses play.
                  preload="none"
                  poster={video.poster ?? undefined}
                  className="aspect-video w-full bg-ink"
                  aria-label={t(`videos.${video.id}`)}
                >
                  <source src={video.src} />
                </video>
              ) : (
                <div className="flex aspect-video flex-col items-center justify-center gap-2 bg-canvas text-ink-muted">
                  <CirclePlay size={28} strokeWidth={1.75} aria-hidden="true" />
                  <span className="text-xs">{t("soon")}</span>
                </div>
              )}
              <figcaption className="flex items-start justify-between gap-3 p-4">
                <span className="text-sm font-semibold text-ink">{t(`videos.${video.id}`)}</span>
                {video.src && (
                  <span className="shrink-0 text-xs leading-5 tabular-nums text-ink-muted" dir="ltr">
                    {Math.floor(video.seconds / 60)}:{String(video.seconds % 60).padStart(2, "0")}
                  </span>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </PageContainer>
  );
}
