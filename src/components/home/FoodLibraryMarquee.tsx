import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CountUp } from "./CountUp";
import { ENGLISH_FOODS } from "./englishFoods";
import { FOOD_LIBRARY } from "./foodLibrary";
import { Reveal } from "./Reveal";

const TONES = ["bg-mkt-mint", "bg-primary", "bg-status-attention", "bg-mkt-emerald"];

/**
 * Two counter-scrolling tickers of the platform's own local food
 * catalog — the honest replacement for a "trusted by" logo strip on a
 * product that has no customer logos to show yet. Each chip is a real
 * food with its stored kcal/100 g: our own dishes in both names on the
 * Arabic page (`foodLibrary.ts`), everyday British names on the English
 * one (`englishFoods.ts`).
 *
 * Pure CSS: the track holds the list twice and translates by half its
 * width, so the loop is seamless. Direction follows `dir` (see
 * `.mkt-marquee-track` in globals.css), the second row runs the other
 * way, and hovering pauses both. The duplicate copy is `aria-hidden` so
 * screen readers hear each dish once.
 */
export async function FoodLibraryMarquee() {
  const t = await getTranslations("home.library");
  const locale = await getLocale();
  const foods: readonly StripFood[] = locale === "ar" ? FOOD_LIBRARY.map(({ ar, en, kcal }) => ({ name: ar, other: en, kcal })) : ENGLISH_FOODS;
  const half = Math.ceil(foods.length / 2);
  const rows = [foods.slice(0, half), foods.slice(half)];

  return (
    <section className="relative border-y border-divider bg-white/60 py-12 lg:py-16" aria-label={t("eyebrow")}>
      <Reveal className="mx-auto mb-8 max-w-3xl px-4 text-center">
        <p className="text-sm font-semibold text-mkt-emerald-deep">{t("eyebrow")}</p>
        <h2 className="mt-2 text-balance text-xl font-bold text-ink sm:text-2xl">{t("title")}</h2>
      </Reveal>

      <div className="flex flex-col gap-3">
        {rows.map((row, i) => (
          <div key={i} className="mkt-marquee overflow-hidden">
            <div
              className="mkt-marquee-track gap-3 pe-3"
              data-reverse={i === 1 ? "" : undefined}
              style={{ "--marquee-duration": i === 0 ? "70s" : "85s" } as React.CSSProperties}
            >
              {[false, true].map((duplicate) => (
                <div key={String(duplicate)} className="flex shrink-0 gap-3" aria-hidden={duplicate || undefined}>
                  {row.map((food, j) => (
                    <Chip key={`${food.name}-${j}`} food={food} tone={TONES[(i + j) % TONES.length]} unit={t("kcalUnit")} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Real figures from the shipped catalog and the daily job, not marketing estimates. */}
      <Reveal delayMs={120} className="mx-4 mt-10 grid max-w-5xl grid-cols-2 gap-px overflow-hidden rounded-3xl border border-ink/[0.07] bg-ink/[0.07] sm:mx-6 sm:grid-cols-4 lg:mx-auto">
        {(["1", "2", "3", "4"] as const).map((n) => (
          <div key={n} className="flex flex-col items-center gap-1 bg-white px-4 py-5 text-center">
            <CountUp
              value={t(`stat${n}Value`)}
              className="mkt-nums text-2xl font-extrabold text-mkt-teal-deep sm:text-3xl"
              dir="ltr"
            />
            <span className="text-xs font-medium text-ink-muted sm:text-sm">{t(`stat${n}Label`)}</span>
          </div>
        ))}
      </Reveal>

      <p className="mt-6 text-center">
        <Link href="/arabic-food-calories" prefetch={false} className="inline-flex min-h-11 items-center font-bold text-mkt-teal-deep underline-offset-4 hover:underline">
          {t("allLink")}
        </Link>
      </p>
    </section>
  );
}

type StripFood = { name: string; other?: string; kcal: number };

function Chip({ food, tone, unit }: { food: StripFood; tone: string; unit: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-3 rounded-full border border-ink/[0.07] bg-white px-4 py-2 shadow-[0_1px_2px_rgba(11,46,48,0.04)] transition-colors hover:border-primary/30">
      <span className={`h-2 w-2 rounded-full ${tone}`} aria-hidden="true" />
      <span className="text-sm font-semibold text-ink">{food.name}</span>
      {food.other && <span className="text-xs text-ink-muted/80">{food.other}</span>}
      <span className="mkt-nums rounded-full bg-canvas px-2 py-0.5 text-[11px] font-semibold text-mkt-teal-deep">
        {food.kcal} <span className="font-normal text-ink-muted">{unit}</span>
      </span>
    </span>
  );
}
