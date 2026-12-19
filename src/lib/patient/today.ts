/**
 * Which plan meals belong to a day, and which are already logged. Mirrors the
 * app (meal_plan_entities.dart): `day_index` null repeats daily, otherwise
 * 0 = Monday … 6 = Sunday. No imports, so `npm test` runs it as is.
 */

type ItemLike = { id: number; alternatives?: { id: number }[] };
type MealLike = { day_index: number | null; items: ItemLike[] };

export function dayIndexOf(day: Date): number {
  return (day.getDay() + 6) % 7;
}

export function mealsForDay<M extends MealLike>(plan: { meals: M[] }, day: Date): M[] {
  const index = dayIndexOf(day);

  return plan.meals.filter((meal) => meal.day_index === null || meal.day_index === index);
}

export function loggedItemIds(logs: { meal_item_id: number | null }[]): Set<number> {
  return new Set(logs.flatMap((log) => (log.meal_item_id === null ? [] : [log.meal_item_id])));
}

export function mealIsLogged(meal: MealLike, loggedIds: Set<number>): boolean {
  return meal.items.some((item) => loggedIds.has(item.id) || (item.alternatives ?? []).some((alt) => loggedIds.has(alt.id)));
}

/** YYYY-MM-DD of the device's own calendar day. */
export function isoDate(day: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");

  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}
