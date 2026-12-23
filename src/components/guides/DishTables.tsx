import { getTranslations } from "next-intl/server";
import { DISH_GROUPS } from "@/lib/guides/arabicDishes";

const NUTRIENTS = ["protein", "carbs", "fat", "fiber"] as const;

/**
 * The calorie table, one per kind of dish. On a phone each row becomes a card:
 * the dish and its calories, then the other values under their names, so
 * nothing scrolls sideways.
 */
export async function DishTables({ locale }: { locale: string }) {
  const t = await getTranslations("guides.calories.table");

  return DISH_GROUPS.map(({ id, dishes }) => (
    <section key={id}>
      <h2 className="text-2xl font-extrabold text-ink">{t(`groups.${id}`)}</h2>
      <table className="mt-4 w-full overflow-hidden rounded-panel border border-border bg-card text-start max-md:block md:table-fixed">
        <caption className="sr-only">{t("caption", { group: t(`groups.${id}`) })}</caption>
        <thead className="bg-mkt-mint-bg text-sm text-ink max-md:sr-only">
          <tr>
            <th scope="col" className="w-[34%] px-4 py-3 text-start font-bold">{t("dish")}</th>
            <th scope="col" className="px-3 py-3 text-start font-bold">{t("kcal")}</th>
            {NUTRIENTS.map((key) => (
              <th key={key} scope="col" className="px-3 py-3 text-start font-bold">{t(key)}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-divider max-md:block">
          {dishes.map((dish) => (
            <tr key={dish.en} className="max-md:grid max-md:grid-cols-4 max-md:gap-x-2 max-md:gap-y-2 max-md:p-4">
              <th scope="row" className="text-start font-bold text-ink max-md:col-span-3 md:px-4 md:py-3">
                {locale === "ar" ? dish.ar : dish.en}
                <span lang={locale === "ar" ? "en" : "ar"} className="block text-xs font-normal text-ink-muted">
                  {locale === "ar" ? dish.en : dish.ar}
                </span>
              </th>
              <td className="font-extrabold text-mkt-teal-deep max-md:text-end md:px-3 md:py-3">
                {dish.kcal}
                <span className="block text-xs font-normal text-ink-muted md:hidden">{t("kcal")}</span>
              </td>
              {NUTRIENTS.map((key) => (
                <td key={key} className="text-sm text-ink-soft md:px-3 md:py-3">
                  <span className="block text-xs text-ink-muted md:hidden">{t(key)}</span>
                  {dish[key]} {t("unit")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  ));
}
