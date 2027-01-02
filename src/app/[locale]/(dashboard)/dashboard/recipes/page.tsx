"use client";

import { NextStepEmpty } from "@/components/ui/NextStepEmpty";
import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Archive, CheckCircle2, ChefHat, Pencil, Plus, ShieldAlert } from "lucide-react";
import { useRemembered } from "@/components/ui/useRemembered";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { PageHeader } from "@/components/ui/PageHeader";
import { RecipeForm } from "@/components/recipes/RecipeForm";
import { formatNumber } from "@/lib/patient/names";
import { archiveRecipe, listRecipes, saveRecipe, updateRecipePlans, type Recipe } from "@/lib/recipes/api";

/**
 * Her recipes: a dish built from ingredients, with calories, macros and allergens computed from them. A recipe a plan
 * already uses is never changed in place: saving an edit makes a new version (plans keep the old one until she
 * updates them from the plan, see the plan designer).
 */
export default function RecipesPage() {
  const t = useTranslations("recipes");
  const tGroup = useTranslations("healthRecords.group");
  const { authorizedFetch } = useAuth();
  const locale = useLocale();

  const [recipes, setRecipes] = useRemembered<Recipe[] | null>("recipes", null);
  const [editing, setEditing] = useState<Recipe | "new" | null>(null);
  const [notice, setNotice] = useState<"saved" | "versioned" | "archived" | null>(null);
  const [planResult, setPlanResult] = useState<{ updated: number; review: number } | "failed" | null>(null);
  const [confirmArchive, setConfirmArchive] = useState<Recipe | null>(null);
  const [archiveFailed, setArchiveFailed] = useState(false);

  const load = useCallback(() => {
    listRecipes(authorizedFetch).then((r) => {
      if (r.ok) setRecipes(r.data.data);
    });
  }, [authorizedFetch, setRecipes]);

  useEffect(() => {
    load();
  }, [load]);

  // The page's own language, not the browser's: a German one writes 1,234 as "1.234".
  const fmt = (n: number) => formatNumber(Math.round(n), locale);

  return (
    <div className="flex flex-col gap-7">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus size={18} strokeWidth={2} />
            {t("add")}
          </Button>
        }
      />

      {notice !== null && (
        <p role="status" className="flex items-center gap-2 rounded-field bg-status-on-track-bg px-4 py-3 text-sm font-semibold text-status-on-track-ink">
          <CheckCircle2 size={18} />
          {t(`notice.${notice}`)}
        </p>
      )}

      {planResult !== null && (
        <p role="status" className={`rounded-field px-4 py-3 text-sm font-semibold ${planResult === "failed" || planResult.review > 0 ? "bg-status-attention-bg text-status-attention-ink" : "bg-status-on-track-bg text-status-on-track-ink"}`}>
          {planResult === "failed" ? t("plansFailed") : t("plansUpdated", { updated: planResult.updated, review: planResult.review })}
        </p>
      )}

      {recipes === null ? (
        <p className="py-10 text-center text-sm text-ink-muted">…</p>
      ) : recipes.length === 0 ? (
        <div className="rounded-panel border border-border/70 bg-card px-5 py-14 shadow-panel">
          <NextStepEmpty icon={ChefHat} title={t("firstRun.title")} body={t("firstRun.body")} action={{ label: t("add"), onClick: () => setEditing("new") }} />
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {recipes.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 rounded-panel border border-border/70 bg-card p-5 shadow-panel">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-ink">{r.name}</h2>
                  <p className="text-sm text-ink-muted">
                    {t("servingsCount", { count: r.servings })}
                    {r.version > 1 ? ` · ${t("version", { n: r.version })}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button type="button" aria-label={t("edit")} onClick={() => setEditing(r)} className="rounded-full p-2 text-ink-muted hover:bg-canvas hover:text-primary">
                    <Pencil size={18} strokeWidth={1.75} />
                  </button>
                  <button type="button" aria-label={t("archive")} onClick={() => { setArchiveFailed(false); setConfirmArchive(r); }} className="rounded-full p-2 text-ink-muted hover:bg-canvas hover:text-danger">
                    <Archive size={18} strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              <p className="text-sm text-ink">
                {t("perServing", {
                  kcal: fmt(r.nutrition.per_serving.calories),
                  protein: fmt(r.nutrition.per_serving.protein_g),
                  carbs: fmt(r.nutrition.per_serving.carbs_g),
                  fat: fmt(r.nutrition.per_serving.fat_g),
                })}
              </p>

              <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                {r.nutrition.unverified ? (
                  <span className="flex items-center gap-1 rounded-full bg-status-attention-bg px-2.5 py-1 text-status-attention-ink">
                    <ShieldAlert size={14} />
                    {t("unverified")}
                  </span>
                ) : (r.nutrition.allergens ?? []).length === 0 ? (
                  <span className="rounded-full bg-status-on-track-bg px-2.5 py-1 text-status-on-track-ink">{t("noAllergens")}</span>
                ) : (
                  (r.nutrition.allergens ?? []).map((g) => (
                    <span key={g} className="rounded-full bg-status-late-bg px-2.5 py-1 text-status-late-ink">
                      {tGroup(g as never)}
                    </span>
                  ))
                )}
                {r.version > 1 && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await updateRecipePlans(authorizedFetch, r.id);
                      setPlanResult(res.ok ? { updated: res.data.updated, review: res.data.needs_review.length } : "failed");
                    }}
                    className="rounded-full border border-primary/40 px-2.5 py-1 text-primary hover:bg-primary/5"
                  >
                    {t("updatePlans")}
                  </button>
                )}
                {!r.grams_loggable && <span className="rounded-full bg-canvas px-2.5 py-1 text-ink-soft">{t("servingsOnly")}</span>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" || editing === null ? t("addTitle") : t("editTitle")} size="lg">
        {editing !== null && (
          <RecipeForm
            recipe={editing === "new" ? null : editing}
            onCancel={() => setEditing(null)}
            onSubmit={async (payload) => {
              const existing = editing === "new" ? undefined : editing.id;
              const result = await saveRecipe(authorizedFetch, payload, existing);
              if (!result.ok) return { ok: false, error: result.error.message };
              setNotice(existing !== undefined && result.data.id !== existing ? "versioned" : "saved");
              setEditing(null);
              load();
              return { ok: true };
            }}
          />
        )}
      </Dialog>

      <Dialog open={confirmArchive !== null} onClose={() => setConfirmArchive(null)} title={t("archiveTitle")}>
        <p className="text-sm text-ink">{t("archiveBody", { name: confirmArchive?.name ?? "" })}</p>
        {archiveFailed && <p role="alert" className="mt-3 text-sm text-status-late">{t("archiveFailed")}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmArchive(null)}>
            {t("cancel")}
          </Button>
          <Button
            onClick={async () => {
              if (!confirmArchive) return;
              const { ok } = await archiveRecipe(authorizedFetch, confirmArchive.id);
              setArchiveFailed(!ok);
              if (!ok) return;
              setNotice("archived");
              load();
              setConfirmArchive(null);
            }}
          >
            {t("archive")}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
