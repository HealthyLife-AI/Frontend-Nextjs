/**
 * The public pages written for what nutritionists and their clients search for.
 * `key` is the page's texts under "guides" in the messages.
 */
export const GUIDES = [
  { slug: "nutrition-clinic-software", key: "clinic" },
  { slug: "meal-planning-software", key: "mealPlans" },
  { slug: "arabic-food-calories", key: "calories" },
] as const;

export type Guide = (typeof GUIDES)[number];

export type GuideSection = { title: string; body?: string; items?: string[]; ordered?: boolean };
export type GuideQuestion = { q: string; a: string };
