import type { Food } from "@/lib/clients/types";

/** A food's name in the page language, falling back to the other one. */
export function foodName(food: Pick<Food, "name_ar" | "name_en">, locale: string): string {
  return (locale === "ar" ? food.name_ar ?? food.name_en : food.name_en ?? food.name_ar) ?? "";
}

/** Grouped Latin digits per the dashboard number rule. */
export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-GB", { maximumFractionDigits: 1 }).format(value);
}

const dateLocale = (locale: string) => (locale === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB");

/** "Tuesday 22 December" in the page language. */
export function formatDay(day: Date, locale: string): string {
  return new Intl.DateTimeFormat(dateLocale(locale), { weekday: "long", day: "numeric", month: "long" }).format(day);
}

/** The weekday alone, short enough for a day chip. */
export function formatWeekday(day: Date, locale: string): string {
  return new Intl.DateTimeFormat(dateLocale(locale), { weekday: locale === "ar" ? "long" : "short" }).format(day);
}

/** "22 Dec" for an ISO date or time. */
export function formatShortDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(dateLocale(locale), { day: "numeric", month: "short" }).format(new Date(iso.length === 10 ? `${iso}T12:00:00` : iso));
}

/** "2:30 pm" from a clinic wall clock (see clinicTime). */
export function formatClock({ hour, minute }: { hour: number; minute: number }, locale: string): string {
  return new Intl.DateTimeFormat(dateLocale(locale), { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }).format(new Date(Date.UTC(2026, 0, 1, hour, minute)));
}
