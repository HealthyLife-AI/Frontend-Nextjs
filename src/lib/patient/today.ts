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

/** The hour each meal's time ends; a snack takes the time of the meal before it. */
const ENDS_AT: Record<string, number> = { breakfast: 11, lunch: 17, dinner: 24 };

/** The meal to put first: the first unlogged one whose time has not passed, else any unlogged one. */
export function nextMeal<M extends MealLike & { name: string }>(meals: M[], loggedIds: Set<number>, now: Date): M | null {
  let end = 13;
  const open = meals.flatMap((meal) => {
    end = ENDS_AT[meal.name] ?? end;
    return mealIsLogged(meal, loggedIds) ? [] : [{ meal, end: meal.name === "snack" ? Math.max(end, 13) : end }];
  });

  return (open.find((o) => o.end > now.getHours()) ?? open[0])?.meal ?? null;
}

/** The next `count` calendar days, today first. */
export function daysFrom(today: Date, count: number): Date[] {
  return Array.from({ length: count }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i, 12));
}
