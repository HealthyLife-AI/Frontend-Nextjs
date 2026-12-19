import type { Food } from "@/lib/clients/types";

/** A food's name in the page language, falling back to the other one. */
export function foodName(food: Pick<Food, "name_ar" | "name_en">, locale: string): string {
  return (locale === "ar" ? food.name_ar ?? food.name_en : food.name_en ?? food.name_ar) ?? "";
}

/** Grouped Latin digits per the dashboard number rule. */
export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-GB", { maximumFractionDigits: 1 }).format(value);
}
