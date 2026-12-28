"use client";

import { useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { ActivityFilter } from "@/components/admin/ActivityFilter";
import { useAuth } from "@/components/auth/AuthProvider";
import { Pager } from "@/components/foods/FoodTable";
import { Skeleton } from "@/components/ui/Skeleton";
import { useRemembered } from "@/components/ui/useRemembered";
import type { Activity, ActivityPage, ActivityQuery } from "@/lib/admin/api";
import type { ApiResult, Fetcher } from "@/lib/api";
import { remembered } from "@/lib/remembered";

const TEXT = {
  nutritionists: { search: "searchNutritionists", empty: "nutritionistsEmpty" },
  patients: { search: "searchPatients", empty: "patientsEmpty" },
} as const;

/**
 * People and when each last used the platform, for the admin: the split and
 * its filter, a search, and the rows as the page draws them. One list for
 * nutritionists and patients, so both are read the same way.
 */
export function ActivityList<P extends ActivityPage<unknown>>({
  of,
  load,
  children,
}: {
  of: keyof typeof TEXT;
  load: (fetcher: Fetcher, params: ActivityQuery) => Promise<ApiResult<P>>;
  /** Cards below `md`, a table above it. `change` is for a row that edits what it shows. */
  children: (page: P, change: Dispatch<SetStateAction<P | null>>) => ReactNode;
}) {
  const t = useTranslations("admin");
  const { authorizedFetch } = useAuth();

  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [activity, setActivity] = useState<Activity | null>(null);
  const [page, setPage] = useState(1);
  const listKey = `admin:${of}:${JSON.stringify([term, activity, page])}`;
  const [data, setData] = useRemembered<P | null>(listKey, null);
  // The list whose answer is on screen: the rows of another filter are never shown under this one.
  const [answered, setAnswered] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(query.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    load(authorizedFetch, { q: term, activity, page }).then((r) => {
      if (cancelled) return;
      setFailed(!r.ok);
      if (r.ok) {
        setData(r.data);
        setAnswered(listKey);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [load, authorizedFetch, term, activity, page, listKey, setData]);

  const loading = data === null || (answered !== listKey && !remembered.has(listKey));

  return (
    <section className="overflow-hidden rounded-panel border border-border/70 bg-card shadow-panel">
      <div className="flex flex-col gap-4 border-b border-divider p-4 sm:p-5">
        {/* An API without the activity yet: the page stays what it was. */}
        {(data === null || data.meta.activity) && (
          <ActivityFilter
            of={of}
            counts={data?.meta.activity ?? null}
            days={data?.meta.activity_days ?? null}
            value={activity}
            onChange={(next) => {
              setActivity(next);
              setPage(1);
            }}
          />
        )}
        <label className="relative flex items-center">
          <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute start-4 text-ink-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={t(TEXT[of].search)}
            className="h-11 w-full rounded-full border border-border bg-canvas/70 ps-11 pe-4 text-sm text-ink outline-none transition-all placeholder:text-ink-muted hover:border-primary/30 focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
          />
        </label>
      </div>

      {failed ? (
        <p role="alert" className="px-5 py-14 text-center text-sm text-status-late-ink">
          {t("loadFailed")}
        </p>
      ) : loading ? (
        <div className="p-4 sm:p-5">
          <Skeleton rows={6} />
        </div>
      ) : data.data.length === 0 ? (
        <p className="px-5 py-14 text-center text-sm text-ink-muted">{t(activity || term ? "activityNoMatch" : TEXT[of].empty)}</p>
      ) : (
        <>
          {children(data, setData)}
          <Pager page={data.meta.current_page} lastPage={data.meta.last_page} total={data.meta.total} onPage={setPage} />
        </>
      )}
    </section>
  );
}
