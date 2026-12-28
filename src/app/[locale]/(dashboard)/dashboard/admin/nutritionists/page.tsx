"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ActivityFilter } from "@/components/admin/ActivityFilter";
import { NutritionistCard, NutritionistRow } from "@/components/admin/NutritionistRows";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { useRemembered } from "@/components/ui/useRemembered";
import { Pager } from "@/components/foods/FoodTable";
import { listAdminNutritionists, setNutritionistCountry, type AdminNutritionistPage, type NutritionistActivity } from "@/lib/admin/api";
import { remembered } from "@/lib/remembered";

/**
 * Every nutritionist account on the platform: who still uses the dashboard,
 * who stopped, and how many patients each has. Counts and a time only; nothing
 * here opens or names a patient.
 */
export default function AdminNutritionistsPage() {
  const t = useTranslations("admin");
  const locale = useLocale();
  const { authorizedFetch } = useAuth();

  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [activity, setActivity] = useState<NutritionistActivity | null>(null);
  const [page, setPage] = useState(1);
  const listKey = `admin:nutritionists:${JSON.stringify([term, activity, page])}`;
  const [data, setData] = useRemembered<AdminNutritionistPage | null>(listKey, null);
  // The list whose answer is on screen: the rows of another filter are never shown under this one.
  const [answered, setAnswered] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [countryError, setCountryError] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(query.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    listAdminNutritionists(authorizedFetch, { q: term, activity, page }).then((r) => {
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
  }, [authorizedFetch, term, activity, page, listKey, setData]);

  async function changeCountry(id: number, country: string) {
    setCountryError(false);
    const r = await setNutritionistCountry(authorizedFetch, id, country);

    if (!r.ok) return setCountryError(true);
    setData((d) => (d ? { ...d, data: d.data.map((n) => (n.id === id ? { ...n, country: r.data.country } : n)) } : d));
  }

  const loading = data === null || (answered !== listKey && !remembered.has(listKey));
  const rows = data?.data ?? [];

  return (
    <div className="flex flex-col gap-7">
      <PageHeader eyebrow={t("eyebrow")} title={t("nutritionistsTitle")} subtitle={t("nutritionistsSubtitle")} />

      <section className="overflow-hidden rounded-panel border border-border/70 bg-card shadow-panel">
        <div className="flex flex-col gap-4 border-b border-divider p-4 sm:p-5">
          {/* An API without the activity yet: the page stays what it was. */}
          {(data === null || data.meta.activity) && (
            <ActivityFilter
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
              placeholder={t("searchNutritionists")}
              className="h-11 w-full rounded-full border border-border bg-canvas/70 ps-11 pe-4 text-sm text-ink outline-none transition-all placeholder:text-ink-muted hover:border-primary/30 focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
            />
          </label>
        </div>

        {countryError && (
          <p role="alert" className="mx-4 mt-3 rounded-field bg-status-late-bg px-3.5 py-2.5 text-sm text-status-late-ink">
            {t("countryFailed")}
          </p>
        )}

        {failed ? (
          <p role="alert" className="px-5 py-14 text-center text-sm text-status-late-ink">
            {t("loadFailed")}
          </p>
        ) : loading ? (
          <div className="p-4 sm:p-5">
            <Skeleton rows={6} />
          </div>
        ) : rows.length === 0 ? (
          <p className="px-5 py-14 text-center text-sm text-ink-muted">{t(activity || term ? "nutritionistsNoMatch" : "nutritionistsEmpty")}</p>
        ) : (
          <>
            <ul className="divide-y divide-divider md:hidden">
              {rows.map((n) => (
                <NutritionistCard key={n.id} nutritionist={n} countries={data.countries} locale={locale} onCountry={changeCountry} />
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 bg-mkt-mint-bg/60 text-xs font-bold text-mkt-teal-deep">
                    <th className="px-5 py-3.5 text-start">{t("colName")}</th>
                    <th className="px-3 py-3.5 text-start">{t("colLastActive")}</th>
                    <th className="px-3 py-3.5 text-start">{t("colClients")}</th>
                    <th className="px-3 py-3.5 text-start">{t("colCountry")}</th>
                    <th className="px-5 py-3.5 text-start max-xl:hidden">{t("colJoined")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((n) => (
                    <NutritionistRow key={n.id} nutritionist={n} countries={data.countries} locale={locale} onCountry={changeCountry} />
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={data.meta.current_page} lastPage={data.meta.last_page} total={data.meta.total} onPage={setPage} />
          </>
        )}
      </section>
    </div>
  );
}
