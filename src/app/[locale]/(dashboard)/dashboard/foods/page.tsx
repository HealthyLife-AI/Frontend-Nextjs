"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Plus, Search } from "lucide-react";
import { useRemembered } from "@/components/ui/useRemembered";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { PageHeader } from "@/components/ui/PageHeader";
import { FoodForm } from "@/components/foods/FoodForm";
import { FoodTable, Pager } from "@/components/foods/FoodTable";
import { addMyFood, listMyFoods, searchCatalog, setFoodCost, submitFood, type CatalogFood, type FoodPage } from "@/lib/foods/api";

/**
 * Nutritionist's view of the food catalog: search the approved database
 * (USDA + curated Arabic foods + approved submissions), and submit local
 * foods. A submission is pending until an admin approves it (BR-5) —
 * meal plans and client logs only accept approved foods — so "my added
 * foods" shows each one's review status.
 */
export default function FoodsPage() {
  const t = useTranslations("foods");
  const { authorizedFetch } = useAuth();

  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<FoodPage | null>(null);
  const [mine, setMine] = useRemembered<FoodPage | null>("foods:mine", null);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<"private" | "review" | null>(null);
  const [visibility, setVisibility] = useState<"private" | "public">("private");
  const [costError, setCostError] = useState(false);

  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchCatalog(authorizedFetch, term, page).then((r) => {
        if (!cancelled && r.ok) setResults(r.data);
      });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [authorizedFetch, term, page]);

  const loadMine = useCallback(() => {
    listMyFoods(authorizedFetch).then((r) => {
      if (r.ok) setMine(r.data);
    });
  }, [authorizedFetch, setMine]);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  // The cost tier is the nutritionist's own country's and applies at once: write it, then show it in the row.
  async function changeCost(food: CatalogFood, tier: string | null) {
    setCostError(false);
    const r = await setFoodCost(authorizedFetch, food.id, tier);

    if (!r.ok) return setCostError(true);

    const apply = (page: FoodPage | null) => (page ? { ...page, data: page.data.map((f) => (f.id === food.id ? { ...f, cost_tier: tier as CatalogFood["cost_tier"] } : f)) } : page);
    setResults(apply);
    setMine(apply);
  }

  return (
    <div className="flex flex-col gap-7">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus size={18} strokeWidth={2} />
            {t("addButton")}
          </Button>
        }
      />

      {notice !== null && (
        <p role="status" className="flex items-center gap-2 rounded-field bg-status-on-track-bg px-4 py-3 text-sm font-semibold text-status-on-track">
          <CheckCircle2 size={18} />
          {t(notice === "private" ? "addedPrivate" : "submitted")}
        </p>
      )}

      <section className="overflow-hidden rounded-panel border border-border/70 bg-card shadow-panel">
        <div className="border-b border-divider p-4">
          <label className="relative flex items-center">
            <Search size={18} className="pointer-events-none absolute start-4 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={t("searchPlaceholder")}
              className="h-12 w-full rounded-full border border-border bg-canvas/70 ps-11 pe-4 text-sm text-ink outline-none transition-all placeholder:text-ink-muted hover:border-primary/30 focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
            />
          </label>
        </div>

        {term.length < 2 ? (
          <p className="px-5 py-14 text-center text-sm text-ink-muted">{t("searchHint")}</p>
        ) : results ? (
          <>
            {costError && (
              <p role="alert" className="mx-4 mt-3 rounded-field bg-status-late-bg px-3.5 py-2.5 text-sm text-status-late">
                {t("costFailed")}
              </p>
            )}
            <FoodTable foods={results.data} empty={t("noResults")} onCostChange={changeCost} showKitchen />
            <Pager page={results.meta.current_page} lastPage={results.meta.last_page} total={results.meta.total} onPage={setPage} />
          </>
        ) : (
          <p className="px-5 py-14 text-center text-sm text-ink-muted">…</p>
        )}
      </section>

      <section className="overflow-hidden rounded-panel border border-border/70 bg-card shadow-panel">
        <h2 className="border-b border-divider px-5 py-4 text-base font-bold text-ink">{t("mySubmissions")}</h2>
        {mine ? (
          <FoodTable foods={mine.data} showStatus showSource={false} empty={t("mySubmissionsEmpty")} />
        ) : (
          <p className="px-5 py-10 text-center text-sm text-ink-muted">…</p>
        )}
      </section>

      <Dialog open={adding} onClose={() => setAdding(false)} title={t("addTitle")} size="lg">
        <fieldset className="mb-4 grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">{t("visibilityLabel")}</legend>
          {(["private", "public"] as const).map((v) => (
            <label
              key={v}
              className={`flex cursor-pointer flex-col gap-1 rounded-field border px-4 py-3 text-sm transition-colors ${
                visibility === v ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
              }`}
            >
              <span className="flex items-center gap-2 font-semibold text-ink">
                <input type="radio" name="visibility" value={v} checked={visibility === v} onChange={() => setVisibility(v)} className="accent-primary" />
                {t(v === "private" ? "visibilityPrivate" : "visibilityPublic")}
              </span>
              <span className="text-ink-muted">{t(v === "private" ? "addNotePrivate" : "addNote")}</span>
            </label>
          ))}
        </fieldset>
        <FoodForm
          submitLabel={t(visibility === "private" ? "submitPrivate" : "submit")}
          onCancel={() => setAdding(false)}
          onSubmit={async (payload) => {
            const result = visibility === "private" ? await addMyFood(authorizedFetch, payload) : await submitFood(authorizedFetch, payload);
            if (!result.ok) return { ok: false, error: result.error };
            setAdding(false);
            setNotice(visibility === "private" ? "private" : "review");
            loadMine();
            return { ok: true };
          }}
        />
      </Dialog>
    </div>
  );
}
