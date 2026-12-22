"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, Heart, Loader2, Search, ShieldAlert, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { PhoneSheet } from "@/components/ui/PhoneSheet";
import { searchFoods } from "@/lib/mealPlans/api";
import { FoodTagBadges } from "@/components/foods/FoodTagBadges";
import { KitchenStar } from "@/components/foods/KitchenStar";
import type { Food } from "@/lib/clients/types";
import { AllergenNotice, PreferenceNote, useAllergenChecks } from "./AllergenChecks";
import { foodName } from "./mealSlots";

const DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;

/**
 * S3-10 / FR-14: search-as-you-type over the approved food database,
 * used both for adding a planned item and for adding an alternative to
 * one. Debounced client-side (no library — a single `setTimeout` is all
 * this needs) so typing a whole word doesn't fire a request per
 * keystroke against a remote API.
 *
 * Two-step flow, not a single combined form: picking a food and setting
 * its quantity are different decisions (browsing vs. how much), and
 * showing the quantity field only once something is picked keeps the
 * dropdown from competing with a numeric input for the same space.
 *
 * On a phone both steps fill the screen (`PhoneSheet`): the results get all
 * the room above the keyboard, and each food its whole name.
 */
export function FoodAutocomplete({
  onSelect,
  onCancel,
}: {
  onSelect: (food: Food, quantityGrams: number) => void;
  onCancel: () => void;
}) {
  const t = useTranslations("planDesigner.foodPicker");
  const tPref = useTranslations("foodPreferences");
  const locale = useLocale();
  const { authorizedFetch } = useAuth();
  const { checks, request, requestQuantities, nutritionFor } = useAllergenChecks();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Food[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<Food | null>(null);
  // Phase 4, B4: chips that narrow the search results (never what is already in the plan).
  const [economical, setEconomical] = useState(false);
  const [quickPrep, setQuickPrep] = useState(false);
  // «مطبخي»: only the foods she has starred.
  const [kitchenOnly, setKitchenOnly] = useState(false);
  const tTags = useTranslations("foodTags");
  const tKitchen = useTranslations("kitchen");
  const [quantity, setQuantity] = useState("100");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    // Nothing to clear here: the dropdown below already only renders
    // when the query is long enough, regardless of whatever's sitting
    // in `results` from a previous, longer query — so a short query
    // just skips the fetch, it doesn't need to also reset state.
    if (query.trim().length < MIN_QUERY_LENGTH) return;

    let cancelled = false;
    // Necessary setState-in-effect (same justification as PatientsPage's
    // fetch effect): this IS the search, and the loading state has to
    // flip the moment the query changes, not once the debounced fetch
    // resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);

    const timer = setTimeout(async () => {
      const result = await searchFoods(authorizedFetch, query.trim(), { economical, quickPrep, kitchen: kitchenOnly });
      if (cancelled) return;
      const found = result.ok ? result.data.data : [];
      setResults(found);
      setFailed(!result.ok);
      setLoading(false);
      // Ask the server which of these conflict with the patient's approved
      // allergies. The list is usable straight away; the marks fill in.
      void request(found.map((f) => f.id));
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, authorizedFetch, request, economical, quickPrep, kitchenOnly]);

  // With a food picked, its warnings follow the quantity typed (a high index
  // of a small amount is not raised); the call waits for the typing to settle.
  const pickedId = selected?.id;
  useEffect(() => {
    if (pickedId === undefined) return;
    const grams = Number(quantity);
    if (!Number.isFinite(grams) || grams <= 0) return;
    const timer = setTimeout(() => void requestQuantities([{ id: pickedId, grams }]), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [pickedId, quantity, requestQuantities]);

  /**
   * Conflicting foods are marked and sunk below the clean ones — never hidden:
   * a nutritionist may have a reason to use one, and a missing result is worse
   * than a flagged one. Within each group the server's own order (relevance) holds.
   */
  // Phase 2, B4: within that, liked foods lead and disliked ones come last. Never hidden, never blocking.
  const rank = (id: number) => (checks[id]?.conflict ? 10 : 0) + (checks[id]?.preference === "like" ? 0 : checks[id]?.preference === "dislike" ? 2 : 1);
  const ordered = [...results].sort((a, b) => rank(a.id) - rank(b.id));

  if (selected) {
    const qty = Number(quantity);
    const validQty = Number.isFinite(qty) && qty > 0;

    return (
      <PhoneSheet title={t("title")} closeLabel={t("cancel")} onClose={onCancel}>
        <div className="flex flex-col gap-2 overflow-y-auto rounded-field border border-primary/20 bg-primary/5 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1 text-base font-semibold text-ink sm:text-sm sm:font-medium">
              {foodName(selected, locale)}
              <KitchenStar foodId={selected.id} initial={selected.in_kitchen} />
            </span>
            <button type="button" onClick={() => setSelected(null)} aria-label={t("back")} className="tap shrink-0 text-ink-muted hover:text-ink">
              <X size={18} />
            </button>
          </div>
          {/* The warning is here, before "add": the choice is made with it in view. */}
          <AllergenNotice check={checks[selected.id]} nutrition={nutritionFor(selected.id, validQty ? qty : null)} compact />
          <PreferenceNote check={checks[selected.id]} />
          <div className="flex items-center gap-2">
            <input
              type="number"
              inputMode="decimal"
              min="1"
              max="5000"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              onFocus={(e) => e.target.select()}
              aria-label={t("grams")}
              className="h-11 w-24 rounded-field border border-border bg-card px-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 sm:h-9"
              autoFocus
            />
            <span className="text-sm text-ink-muted">{t("grams")}</span>
            <Button type="button" className="ms-auto sm:!h-9 sm:!px-3" disabled={!validQty} onClick={() => validQty && onSelect(selected, qty)}>
              {t("add")}
            </Button>
          </div>
        </div>
      </PhoneSheet>
    );
  }

  const searchable = query.trim().length >= MIN_QUERY_LENGTH;

  return (
    <PhoneSheet title={t("title")} closeLabel={t("cancel")} onClose={onCancel}>
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 bg-card sm:gap-2 sm:rounded-field sm:border sm:border-border sm:p-3 sm:shadow-panel">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute inset-y-0 start-2.5 my-auto text-ink-muted" />
            <input
              ref={inputRef}
              type="text"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              // The results are already there: the keyboard's search key only gives them the whole screen.
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                e.currentTarget.blur();
              }}
              placeholder={t("placeholder")}
              aria-label={t("placeholder")}
              className="h-12 w-full rounded-field border border-border bg-canvas ps-9 pe-3 text-sm text-ink outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 sm:h-9"
            />
          </div>
          <button type="button" onClick={onCancel} className="hidden text-ink-muted hover:text-ink sm:block" aria-label={t("cancel")}>
            <X size={18} />
          </button>
        </div>

        <div className="flex shrink-0 flex-wrap gap-1.5">
          {(
            [
              ["economical", economical, setEconomical, tTags("chipEconomical")],
              ["quickPrep", quickPrep, setQuickPrep, tTags("chipQuickPrep")],
              ["kitchen", kitchenOnly, setKitchenOnly, tKitchen("onlyMine")],
            ] as const
          ).map(([key, on, set, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              onClick={() => set(!on)}
              className={`min-h-9 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors sm:min-h-0 ${on ? "border-primary bg-primary/10 text-primary" : "border-border text-ink-muted hover:border-primary/40"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {!searchable && <p className="px-1 py-2 text-sm text-ink-muted sm:hidden">{t("hint")}</p>}

        {searchable && (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-field border border-border sm:max-h-56 sm:flex-none">
            {loading && (
              <div role="status" className="flex items-center justify-center gap-2 p-3 text-sm text-ink-muted">
                <Loader2 size={14} className="animate-spin" />
                {t("searching")}
              </div>
            )}

            {!loading && failed && (
              <p role="alert" className="p-3 text-center text-sm text-status-late-ink">
                {t("failed")}
              </p>
            )}

            {!loading && !failed && results.length === 0 && <p className="p-3 text-center text-sm text-ink-muted">{t("noResults")}</p>}

            {!loading &&
              ordered.map((food) => {
                const conflict = checks[food.id]?.conflict;
                const Icon = conflict?.severity === "confirmed_allergy" ? ShieldAlert : AlertTriangle;

                return (
                  <div key={food.id} className="flex items-start border-b border-divider last:border-0 hover:bg-canvas">
                    <button
                      type="button"
                      onClick={() => setSelected(food)}
                      className="flex min-w-0 flex-1 flex-col items-stretch gap-0.5 px-3 py-2.5 text-start text-sm sm:py-2"
                    >
                      <span className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                        <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-ink sm:flex-nowrap">
                          {conflict && (
                            <Icon
                              size={14}
                              aria-hidden="true"
                              className={`shrink-0 ${conflict.severity === "confirmed_allergy" ? "text-status-late" : "text-status-attention"}`}
                            />
                          )}
                          <span className="min-w-0 break-words font-semibold sm:truncate sm:font-normal">{foodName(food, locale)}</span>
                          <FoodTagBadges food={food} />
                          {checks[food.id]?.preference === "like" && <Heart size={13} aria-label={tPref("like")} className="shrink-0 fill-status-late/80 text-status-late" />}
                          {checks[food.id]?.preference === "dislike" && <span className="shrink-0 text-xs text-ink-muted">{tPref("dislike")}</span>}
                        </span>
                        <span className="shrink-0 text-xs text-ink-muted">{t("caloriesPer100g", { value: food.calories_per_100g })}</span>
                      </span>
                      {(conflict || checks[food.id]?.unverified || (checks[food.id]?.nutrition_warnings?.length ?? 0) > 0) && <AllergenNotice check={checks[food.id]} compact />}
                    </button>
                    <span className="self-center pe-1.5 sm:self-start sm:pt-1">
                      <KitchenStar foodId={food.id} initial={food.in_kitchen} />
                    </span>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </PhoneSheet>
  );
}
