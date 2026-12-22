import { Apple, Coffee, MoonStar, Soup, type LucideIcon } from "lucide-react";
import type { MealName } from "@/lib/mealPlans/types";

const ICONS: Record<MealName, LucideIcon> = { breakfast: Coffee, snack: Apple, lunch: Soup, dinner: MoonStar };

export function MealIcon({ name, size = 20 }: { name: MealName; size?: number }) {
  const Icon = ICONS[name] ?? Soup;
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />;
}
