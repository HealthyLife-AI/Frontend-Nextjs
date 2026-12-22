/**
 * The shopping list, built from the plan by the app's own rules
 * (shopping_list.dart): planned items only, alternatives named under them; a
 * week is the daily meals seven times plus each weekday meal once. No
 * imports, so `npm test` runs it as is.
 */

export const SHOPPING_SECTIONS = ["produce", "meat_poultry_fish", "dairy_eggs", "grains_starches", "legumes_nuts", "oils_spices", "other"] as const;
export type ShoppingSectionKey = (typeof SHOPPING_SECTIONS)[number];

type FoodLike = { id: number; shopping_section?: string };
type PlanLike<F> = { meals: { day_index: number | null; items: { food: F; quantity_grams: number; alternatives: { food: F }[] }[] }[] };

export type ShoppingItem<F> = { food: F; grams: number; alternatives: F[] };
export type ShoppingSection<F> = { key: ShoppingSectionKey; items: ShoppingItem<F>[] };

/** The list for one weekday (0 = Monday), or the whole week for null. */
export function shoppingList<F extends FoodLike>(plan: PlanLike<F>, dayIndex: number | null): ShoppingSection<F>[] {
  const items = new Map<number, ShoppingItem<F>>();

  for (const meal of plan.meals) {
    if (dayIndex !== null && meal.day_index !== null && meal.day_index !== dayIndex) continue;
    const times = dayIndex === null && meal.day_index === null ? 7 : 1;
    for (const { food, quantity_grams, alternatives } of meal.items) {
      const line = items.get(food.id) ?? { food, grams: 0, alternatives: [] };
      line.grams += quantity_grams * times;
      for (const alt of alternatives) {
        if (alt.food.id !== food.id && !line.alternatives.some((f) => f.id === alt.food.id)) line.alternatives.push(alt.food);
      }
      items.set(food.id, line);
    }
  }

  const sectionOf = (food: F) => SHOPPING_SECTIONS.find((key) => key === food.shopping_section) ?? "other";

  return SHOPPING_SECTIONS.map((key) => ({ key, items: [...items.values()].filter((i) => sectionOf(i.food) === key) })).filter((s) => s.items.length > 0);
}
