"use client";

import { ListChecks } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { acknowledgeReview, getReviews, setTaskDone } from "@/lib/patient/api";
import { patientCache } from "@/lib/patient/cache";
import type { Review, ReviewTask } from "@/lib/patient/care";
import { formatShortDate } from "@/lib/patient/names";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, PatientEmpty, PatientError, PatientSkeleton, PatientTitle } from "./PatientUi";
import { usePatientToast } from "./PatientToast";
import { usePatientQuery } from "./usePatientQuery";
import { useSaver } from "./useSaver";

const TONE = { on_track: "success", small_adjustment: "warning", review_together: "primary" } as const;

/** The nutritionist's notes with their tasks to tick off. */
export function CareReviews() {
  const t = useTranslations("patient.reviews");
  const tSaving = useTranslations("patient.saving");
  const locale = useLocale();
  const { patientFetch } = usePatientAuth();
  const show = usePatientToast();
  const { save, saving } = useSaver();
  const reviews = usePatientQuery("reviews", getReviews);

  if (reviews.data === undefined) return reviews.error ? <PatientError error={reviews.error} onRetry={reviews.reload} /> : <PatientSkeleton rows={3} />;

  const mark = (id: number, done_at: string | null) =>
    patientCache.set<Review[]>("reviews", (current) => current.map((r) => ({ ...r, tasks: r.tasks.map((task) => (task.id === id ? { ...task, done_at } : task)) })));

  /** Ticks at once; goes back if the server did not take it. */
  async function toggle(task: ReviewTask) {
    const done = task.done_at === null;
    mark(task.id, done ? new Date().toISOString() : null);
    const saved = await setTaskDone(patientFetch, task.id, done).then((r) => r.ok, () => false);
    if (saved) return;
    mark(task.id, task.done_at);
    show({ tone: "error", text: tSaving(navigator.onLine ? "failed" : "offline") });
  }

  async function acknowledge(review: Review) {
    if (!(await save(() => acknowledgeReview(patientFetch, review.id), t("thanks")))) return;
    patientCache.set<Review[]>("reviews", (current) => current.map((r) => (r.id === review.id ? { ...r, acknowledged_at: new Date().toISOString() } : r)));
  }

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("title")} back="/patient/care" />
      {reviews.data.length === 0 && <PatientEmpty icon={ListChecks} title={t("empty")} body={t("emptyBody")} />}
      {reviews.data.map((review) => (
        <article key={review.id} className={`${CARD} flex flex-col gap-4 p-5`}>
          <div className="flex items-center justify-between gap-2">
            <Badge tone={TONE[review.rating] ?? "neutral"}>{t(`ratings.${review.rating}`)}</Badge>
            <p className="text-xs text-ink-muted">{formatShortDate(review.created_at, locale)}</p>
          </div>
          {review.note && <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink">{review.note}</p>}
          {review.key_points.length > 0 && (
            <ul className="list-disc ps-5 text-sm leading-relaxed text-ink-soft">
              {review.key_points.map((point, i) => (
                <li key={i}>{point}</li>
              ))}
            </ul>
          )}
          {review.tasks.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-ink">{t("tasks")}</h2>
              <ul className="mt-1">
                {review.tasks.map((task) => (
                  <li key={task.id}>
                    <label className="flex min-h-12 cursor-pointer items-center gap-3">
                      <input type="checkbox" checked={task.done_at !== null} onChange={() => toggle(task)} className="size-5 shrink-0 accent-primary" />
                      <span className={task.done_at ? "text-ink-muted line-through" : "text-ink"}>{task.title}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {review.acknowledged_at === null && (
            <Button type="button" variant="secondary" onClick={() => acknowledge(review)} isLoading={saving} className="h-12">
              {t("acknowledge")}
            </Button>
          )}
        </article>
      ))}
    </main>
  );
}
