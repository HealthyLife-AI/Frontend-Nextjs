"use client";

import { useState } from "react";
import { ChevronDown, Lightbulb, Pin } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { getPosts, markPostRead } from "@/lib/patient/api";
import { patientCache } from "@/lib/patient/cache";
import type { Post } from "@/lib/patient/care";
import { formatShortDate } from "@/lib/patient/names";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, PatientEmpty, PatientError, PatientSkeleton, PatientTitle } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";

/** The nutritionist's tips; opening one reads it in place and marks it read. */
export function CarePosts() {
  const t = useTranslations("patient.posts");
  const locale = useLocale();
  const { patientFetch } = usePatientAuth();
  const posts = usePatientQuery("posts", getPosts);
  const [open, setOpen] = useState<number | null>(null);

  if (posts.data === undefined) return posts.error ? <PatientError error={posts.error} onRetry={posts.reload} /> : <PatientSkeleton rows={4} />;

  function toggle(post: Post) {
    setOpen(open === post.id ? null : post.id);
    if (post.is_read || open === post.id) return;
    patientCache.set<Post[]>("posts", (current) => current.map((p) => (p.id === post.id ? { ...p, is_read: true } : p)));
    markPostRead(patientFetch, post.id).catch(() => null);
  }

  return (
    <main className="flex flex-col gap-3">
      <PatientTitle title={t("title")} back="/patient/care" />
      {posts.data.length === 0 && <PatientEmpty icon={Lightbulb} title={t("empty")} body={t("emptyBody")} />}
      {posts.data.map((post) => {
        const expanded = open === post.id;
        return (
          <article key={post.id} className={CARD}>
            <button type="button" aria-expanded={expanded} onClick={() => toggle(post)} className="flex min-h-16 w-full items-center gap-3 p-4 text-start">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className={`text-ink ${post.is_read ? "font-medium" : "font-bold"}`}>{post.title}</span>
                <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                  {post.pinned && <Pin size={13} strokeWidth={1.75} aria-label={t("pinned")} />}
                  {post.published_at && formatShortDate(post.published_at, locale)}
                  {!post.is_read && <span className="font-semibold text-mkt-teal-deep">· {t("new")}</span>}
                </span>
              </span>
              <ChevronDown size={20} strokeWidth={1.75} className={`shrink-0 text-ink-muted transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            {expanded && <p className="whitespace-pre-line px-4 pb-5 text-[15px] leading-loose text-ink">{post.body}</p>}
          </article>
        );
      })}
    </main>
  );
}
