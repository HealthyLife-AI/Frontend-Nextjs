import { getTranslations } from "next-intl/server";
import { DISH_GROUPS } from "@/lib/guides/arabicDishes";

const NUTRIENTS = ["protein", "carbs", "fat", "fiber"] as const;

/**
 * The calorie table, one per kind of dish. On a phone each row becomes a card:
 * the dish and its calories, then the other values under their names, so
 * nothing scrolls sideways. On paper it is a table again, a line for each dish,
 * so the 58 fit two sheets.
 */
export async function DishTables({ locale }: { locale: string }) {
  const t = await getTranslations("guides.calories.table");

  return DISH_GROUPS.map(({ id, dishes }) => (
    <section key={id} className="print:mb-3 print:break-inside-avoid">
      <h2 className="text-2xl font-extrabold text-ink print:text-base">{t(`groups.${id}`)}</h2>
      <table className="mt-4 w-full overflow-hidden rounded-panel border border-border bg-card text-start max-md:block md:table-fixed print:mt-1 print:table print:table-fixed print:rounded-none">
        <caption className="sr-only">{t("caption", { group: t(`groups.${id}`) })}</caption>
        <thead className="bg-mkt-mint-bg text-sm text-ink max-md:sr-only print:not-sr-only print:table-header-group">
          <tr>
            <th scope="col" className="w-[34%] px-4 py-3 text-start font-bold print:w-[46%] print:py-1">{t("dish")}</th>
            <th scope="col" className="px-3 py-3 text-start font-bold print:py-1">{t("kcal")}</th>
            {NUTRIENTS.map((key) => (
              <th key={key} scope="col" className="px-3 py-3 text-start font-bold print:py-1">{t(key)}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-divider max-md:block print:table-row-group">
          {dishes.map((dish) => (
            <tr key={dish.en} className="max-md:grid max-md:grid-cols-4 max-md:gap-x-2 max-md:gap-y-2 max-md:p-4 print:table-row">
              <th scope="row" className="text-start font-bold text-ink max-md:col-span-3 md:px-4 md:py-3 print:px-4 print:py-1 print:text-sm">
                {locale === "ar" ? dish.ar : dish.en}
                <span lang={locale === "ar" ? "en" : "ar"} className="block text-xs font-normal text-ink-muted print:ms-2 print:inline">
                  {locale === "ar" ? dish.en : dish.ar}
                </span>
              </th>
              <td className="font-extrabold text-mkt-teal-deep max-md:text-end md:px-3 md:py-3 print:px-3 print:py-1 print:text-start print:text-sm">
                {dish.kcal}
                <span className="block text-xs font-normal text-ink-muted md:hidden print:hidden">{t("kcal")}</span>
              </td>
              {NUTRIENTS.map((key) => (
                <td key={key} className="text-sm text-ink-soft md:px-3 md:py-3 print:px-3 print:py-1">
                  <span className="block text-xs text-ink-muted md:hidden print:hidden">{t(key)}</span>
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
