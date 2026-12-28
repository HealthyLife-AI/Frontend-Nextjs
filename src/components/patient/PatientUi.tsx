"use client";

import { ChevronLeft, ChevronRight, CloudOff, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import type { QueryError } from "@/lib/patient/cache";

/** The surface every patient block sits on. */
export const CARD = "rounded-panel bg-card shadow-panel";

/** An inner page's title with a way back (44px, in the reading direction). */
export function PatientTitle({ title, back, subtitle }: { title: string; back?: string; subtitle?: string }) {
  const t = useTranslations("patient");

  return (
    <div className="flex items-center gap-2 py-2">
      {back && (
        <Link
          href={back}
          aria-label={t("back")}
          className="-ms-2 flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-card active:bg-card"
        >
          <ChevronRight size={24} strokeWidth={1.75} className="ltr:-scale-x-100" aria-hidden="true" />
        </Link>
      )}
      <div className="min-w-0">
        <h1 className="text-xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="text-sm text-ink-muted">{subtitle}</p>}
      </div>
    </div>
  );
}

/** Grey shapes in the size of what is coming, so nothing jumps when it arrives. */
export function PatientSkeleton({ rows = 3, hero = false }: { rows?: number; hero?: boolean }) {
  const t = useTranslations("patient");

  return (
    <div role="status" aria-label={t("loading")} className="flex animate-pulse flex-col gap-3 motion-reduce:animate-none">
      {hero && <div className="h-40 rounded-panel bg-border/70" />}
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-20 rounded-panel bg-border/50" />
      ))}
    </div>
  );
}

/** Why a screen could not load, or the session not be checked (`unreachable`). No "try again" when trying again cannot help. */
export function PatientError({ error, onRetry }: { error: QueryError | "unreachable"; onRetry: () => void }) {
  const t = useTranslations("patient.errors");

  return (
    <div role="alert" className={`${CARD} flex flex-col items-center gap-3 p-6 text-center`}>
      <CloudOff size={28} strokeWidth={1.5} className="text-ink-muted" aria-hidden="true" />
      <p className="text-sm text-ink">{t(error)}</p>
      {error !== "ended" && (
        <button type="button" onClick={onRetry} className="min-h-11 rounded-field bg-mkt-mint-bg px-5 text-sm font-semibold text-mkt-teal-deep">
          {t("retry")}
        </button>
      )}
    </div>
  );
}

export function PatientEmpty({ icon: Icon, title, body, children }: { icon: LucideIcon; title: string; body?: string; children?: ReactNode }) {
  return (
    <div className={`${CARD} flex flex-col items-center gap-2 px-6 py-8 text-center`}>
      <span className="mb-1 flex size-14 items-center justify-center rounded-full bg-mkt-mint-bg text-mkt-teal-deep">
        <Icon size={26} strokeWidth={1.6} aria-hidden="true" />
      </span>
      <p className="font-bold text-ink">{title}</p>
      {body && <p className="text-sm leading-relaxed text-ink-soft">{body}</p>}
      {children}
    </div>
  );
}

/** A full-width row that opens another screen. */
export function PatientRow({ href, icon: Icon, title, subtitle, badge }: { href: string; icon: LucideIcon; title: string; subtitle?: string; badge?: ReactNode }) {
  return (
    <Link href={href} className="flex min-h-16 items-center gap-3 px-4 py-3 first:rounded-t-panel last:rounded-b-panel active:bg-canvas">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-field bg-mkt-mint-bg text-mkt-teal-deep">
        <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold text-ink">{title}</span>
        {subtitle && <span className="truncate text-sm text-ink-muted">{subtitle}</span>}
      </span>
      {badge}
      <ChevronLeft size={20} strokeWidth={1.75} className="shrink-0 text-ink-muted ltr:-scale-x-100" aria-hidden="true" />
    </Link>
  );
}

/** One choice among a few; at least 44px tall. */
export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex min-h-11 items-center justify-center gap-2 rounded-field border px-3.5 text-sm font-semibold transition-colors ${
        active ? "border-primary bg-primary/10 text-mkt-teal-deep" : "border-border bg-card text-ink-soft active:bg-canvas"
      }`}
    >
      {children}
    </button>
  );
}

/** How many are waiting; nothing for zero. */
export function CountBadge({ count, label }: { count: number; label: string }) {
  if (count === 0) return null;

  return (
    <span aria-label={`${label}: ${count}`} className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-white">
      {count}
    </span>
  );
}

/** The multi-line input of the patient screens (16px text, so the iPhone does not zoom in). */
export const TEXTAREA =
  "w-full rounded-field border border-border bg-canvas/60 p-3 text-base font-normal text-ink outline-none placeholder:text-ink-muted focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10";
