/**
 * One-tap logging of a plan meal (POST me/meal-logs per item). The patient
 * may swap an item for one of its alternatives first; a swap logs the
 * alternative's own item id, food and grams, so it still counts on-plan.
 * No imports, so `npm test` runs it as is.
 */

type Item = { id: number; food: { id: number }; quantity_grams: number; alternatives: Item[] };

/** `picks` maps a planned item id to the chosen option: 0 = as planned, n = its n-th alternative. */
export type Picks = Record<number, number>;

export function chosenItems<T extends Item>(meal: { items: T[] }, picks: Picks): T[] {
  return meal.items.map((item) => {
    const pick = picks[item.id] ?? 0;

    return pick > 0 && pick <= item.alternatives.length ? (item.alternatives[pick - 1] as T) : item;
  });
}

export type MealLogPayload = { food_id: number; meal_item_id: number; quantity_grams: number; idempotency_key: string };

/** The bodies to send; a key per entry, so a retry of the same tap never logs twice. */
export function mealLogPayloads(items: Item[], newKey: () => string): MealLogPayload[] {
  return items.map((item) => ({
    food_id: item.food.id,
    meal_item_id: item.id,
    quantity_grams: Math.round(item.quantity_grams),
    idempotency_key: newKey(),
  }));
}
