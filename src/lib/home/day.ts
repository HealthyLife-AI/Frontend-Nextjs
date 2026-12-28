/**
 * The home page's day, drawn as the sun's path (`DaySky`): where the sun is
 * now, a place for each of today's appointments, the hours to write under it.
 * When the day is over the moon takes the same path until dawn. Hours are the
 * clinic's (`zone`), like the appointments page. No imports, for `npm test`.
 */
export type DaySlot = { id: number; starts_at: string; ends_at: string; status: string };

export type DayArc<T extends DaySlot = DaySlot> = {
  night: boolean;
  /** The sun (or the moon) on its path: 0 as it rises, 1 as it sets. */
  at: number;
  ticks: { hour: number; at: number }[];
  dots: { id: number; at: number; state: "done" | "next" | "later" }[];
  /** How many appointments today has, done ones included. */
  today: number;
  /** Today's that are not over yet, soonest first. */
  leftToday: T[];
  /** The soonest that is not over yet, on any day given. */
  next: T | null;
};

const HOUR = 60;
const DAY = 24 * HOUR;
const DAWN = 5 * HOUR;
const MORNING = 8 * HOUR;
const EVENING = 20 * HOUR;

const dateIn = (date: Date, timeZone?: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

function minuteIn(date: Date, timeZone?: string): number {
  const [hour, minute] = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date).split(":");
  return Number(hour) * HOUR + Number(minute);
}

export function dayArc<T extends DaySlot>({ now, zone, appointments }: { now: Date; zone?: string; appointments: T[] }): DayArc<T> {
  const live = appointments.filter((a) => a.status !== "cancelled").sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const left = live.filter((a) => a.status === "booked" && Date.parse(a.ends_at) > now.getTime());
  const isToday = (a: T) => dateIn(new Date(a.starts_at), zone) === dateIn(now, zone);
  const today = live.filter(isToday).map((a) => {
    const start = minuteIn(new Date(a.starts_at), zone);
    return { id: a.id, start, end: Math.min(DAY, start + (Date.parse(a.ends_at) - Date.parse(a.starts_at)) / 60_000) };
  });

  const from = Math.floor(Math.min(MORNING, ...today.map((a) => a.start)) / HOUR) * HOUR;
  const to = Math.ceil(Math.max(EVENING, ...today.map((a) => a.end)) / HOUR) * HOUR;
  const minute = minuteIn(now, zone);
  const small = minute < Math.min(DAWN, from);
  const night = small || minute > to;

  // The night runs from this evening's end to tomorrow's dawn; after midnight, from yesterday's.
  const [start, end] = night ? [small ? EVENING : to, DAY + DAWN] : [from, to];
  const place = (m: number) => Math.min(1, Math.max(0, (m - start) / (end - start)));
  const ticks = Array.from({ length: 12 }, (_, i) => i * 4 * HOUR).filter((m) => m >= start && m <= end);
  const next = left[0] ?? null;
  const leftToday = left.filter(isToday);

  return {
    night,
    at: place(small ? minute + DAY : minute),
    ticks: ticks.map((m) => ({ hour: (m / HOUR) % 24, at: place(m) })),
    dots: night ? [] : today.map((a) => ({ id: a.id, at: place(a.start), state: a.id === next?.id ? "next" : leftToday.some((l) => l.id === a.id) ? "later" : "done" })),
    today: today.length,
    leftToday,
    next,
  };
}

/** For «صباح الخير» or «مساء الخير»: the reader's own hour. */
export function partOfDay(hour: number): "morning" | "afternoon" | "evening" {
  if (hour >= 4 && hour < 12) return "morning";
  return hour >= 12 && hour < 17 ? "afternoon" : "evening";
}
