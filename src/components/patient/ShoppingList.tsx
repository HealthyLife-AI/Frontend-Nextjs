"use client";

import { useState } from "react";
import { ShoppingBasket } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Segmented } from "@/components/ui/Segmented";
import { joinList } from "@/lib/format/text";
import { foodName, formatNumber } from "@/lib/patient/names";
import { shoppingList } from "@/lib/patient/shopping";
import { dayIndexOf } from "@/lib/patient/today";
import { CARD, PatientEmpty, PatientError, PatientSkeleton, PatientTitle } from "./PatientUi";
import { usePlan } from "./useMealLogging";

/** What to buy for the week or for today, by aisle. Ticks last while the page is open. */
export function ShoppingList() {
  const t = useTranslations("patient.shopping");
  const tPatient = useTranslations("patient");
  const locale = useLocale();
  const plan = usePlan();
  const [range, setRange] = useState<"week" | "day">("week");
  const [bought, setBought] = useState<Set<number>>(new Set());

  if (plan.data === undefined) return plan.error ? <PatientError error={plan.error} onRetry={plan.reload} /> : <PatientSkeleton rows={5} />;

  const sections = plan.data ? shoppingList(plan.data, range === "week" ? null : dayIndexOf(new Date())) : [];
  const weight = (grams: number) =>
    grams >= 1000 ? t("kg", { value: formatNumber(grams / 1000, locale) }) : tPatient("grams", { value: formatNumber(Math.round(grams), locale) });
  const toggle = (id: number) =>
    setBought((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("title")} back="/patient/plan" />
      <Segmented
        label={t("range")}
        value={range}
        onChange={setRange}
        options={[
          { value: "week", label: t("week") },
          { value: "day", label: t("day") },
        ]}
      />
      {sections.length === 0 && <PatientEmpty icon={ShoppingBasket} title={t("empty")} />}
      {sections.map((section) => (
        <section key={section.key} className="flex flex-col gap-2">
          <h2 className="px-1 text-sm font-bold text-ink-soft">{t(`sections.${section.key}`)}</h2>
          <ul className={`${CARD} divide-y divide-divider`}>
            {section.items.map(({ food, grams, alternatives }) => {
              const done = bought.has(food.id);
              return (
                <li key={food.id}>
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2.5">
                    <input type="checkbox" checked={done} onChange={() => toggle(food.id)} className="size-5 shrink-0 accent-primary" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={done ? "text-ink-muted line-through" : "font-medium text-ink"}>{foodName(food, locale)}</span>
                      {alternatives.length > 0 && (
                        <span className="text-xs text-ink-muted">
                          {tPatient("plan.or", { names: joinList(alternatives.map((alt) => foodName(alt, locale)), locale) })}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-sm text-ink-muted">{weight(grams)}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
