import { useTranslations } from "next-intl";

/** Holds the place of rows or cards that are loading, at about their size, so the page does not jump when they arrive. */
export function Skeleton({ rows = 4, rowClass = "h-14" }: { rows?: number; rowClass?: string }) {
  const t = useTranslations("common");

  return (
    <div role="status" aria-label={t("loading")} className="flex w-full flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className={`block w-full animate-pulse rounded-field bg-ink-muted/10 ${rowClass}`} />
      ))}
    </div>
  );
}
