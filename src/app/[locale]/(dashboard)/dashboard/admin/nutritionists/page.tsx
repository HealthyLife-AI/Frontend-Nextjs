"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { ActivityList } from "@/components/admin/ActivityList";
import { NutritionistCard, NutritionistRow } from "@/components/admin/NutritionistRows";
import { PageHeader } from "@/components/ui/PageHeader";
import { listAdminNutritionists, setNutritionistCountry, type AdminNutritionistPage } from "@/lib/admin/api";

/**
 * Every nutritionist account on the platform: who still uses the dashboard,
 * who stopped, and how many patients and recipes each has. Counts and times
 * only; nothing here opens or names a patient or a recipe.
 */
export default function AdminNutritionistsPage() {
  const t = useTranslations("admin");
  const locale = useLocale();
  const { authorizedFetch } = useAuth();
  const [countryError, setCountryError] = useState(false);

  async function changeCountry(change: Dispatch<SetStateAction<AdminNutritionistPage | null>>, id: number, country: string) {
    setCountryError(false);
    const r = await setNutritionistCountry(authorizedFetch, id, country);

    if (!r.ok) return setCountryError(true);
    change((d) => (d ? { ...d, data: d.data.map((n) => (n.id === id ? { ...n, country: r.data.country } : n)) } : d));
  }

  return (
    <div className="flex flex-col gap-7">
      <PageHeader eyebrow={t("eyebrow")} title={t("nutritionistsTitle")} subtitle={t("nutritionistsSubtitle")} />

      <ActivityList of="nutritionists" load={listAdminNutritionists}>
        {(page, change) => (
          <>
            {countryError && (
              <p role="alert" className="mx-4 mt-3 rounded-field bg-status-late-bg px-3.5 py-2.5 text-sm text-status-late-ink">
                {t("countryFailed")}
              </p>
            )}
            <ul className="divide-y divide-divider md:hidden">
              {page.data.map((n) => (
                <NutritionistCard key={n.id} nutritionist={n} countries={page.countries} locale={locale} onCountry={(id, country) => changeCountry(change, id, country)} />
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 bg-mkt-mint-bg/60 text-xs font-bold text-mkt-teal-deep">
                    <th className="px-4 py-3.5 text-start xl:px-5">{t("colName")}</th>
                    <th className="px-2 py-3.5 text-start xl:px-3">{t("colLastActive")}</th>
                    <th className="px-2 py-3.5 text-start xl:px-3">{t("colClients")}</th>
                    <th className="px-2 py-3.5 text-start xl:px-3">{t("colRecipes")}</th>
                    <th className="px-2 py-3.5 text-start xl:px-3">{t("colCountry")}</th>
                    <th className="px-5 py-3.5 text-start max-xl:hidden">{t("colJoined")}</th>
                  </tr>
                </thead>
                <tbody>
                  {page.data.map((n) => (
                    <NutritionistRow key={n.id} nutritionist={n} countries={page.countries} locale={locale} onCountry={(id, country) => changeCountry(change, id, country)} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </ActivityList>
    </div>
  );
}
