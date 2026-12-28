/**
 * How long ago something happened, the way it is said: «الآن», «قبل ساعتين»,
 * «أمس», «قبل 12 يومًا», «قبل 3 أشهر». Hours up to a day, then calendar days in
 * the viewer's own time zone, so "yesterday" is never the day before it. Latin
 * digits. No imports, for `npm test`.
 */
export function formatAgo(iso: string, locale: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const say = (value: number, unit: Intl.RelativeTimeFormatUnit, numeric: "auto" | "always" = "auto") =>
    new Intl.RelativeTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { numeric }).format(-value, unit);

  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return say(0, "second");
  if (minutes < 60) return say(minutes, "minute");
  if (minutes < 24 * 60) return say(Math.floor(minutes / 60), "hour");

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (days < 60) return say(days, "day");
  if (days < 365) return say(Math.round(days / 30.44), "month", "always");
  return say(Math.floor(days / 365), "year", "always");
}
