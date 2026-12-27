import type { VideoSlot } from "../howItWorks/media.ts";

/**
 * The public pages written for what nutritionists and their clients search for.
 * `key` is the page's texts under "guides" in the messages. `updated` is the day
 * its content last changed: readers see it, and so do search engines. `video` is
 * the short film that shows the same thing in the product, and `picture` the size
 * of its screenshot, public/guides/<slug>.webp. `file` marks a page that prints as
 * a sheet of its own; the sheet is also a PDF in public/files, made from the page
 * by scripts/guide-files.ts.
 */
export type Guide = {
  slug: string;
  key: "clinic" | "mealPlans" | "intake" | "calories";
  updated: string;
  video?: VideoSlot["id"];
  picture?: { width: number; height: number };
  file?: true;
};

export const GUIDES: readonly Guide[] = [
  { slug: "nutrition-clinic-software", key: "clinic", updated: "2026-12-27", video: "followUp", picture: { width: 800, height: 350 } },
  { slug: "meal-planning-software", key: "mealPlans", updated: "2026-12-27", video: "designPlan", picture: { width: 1030, height: 475 } },
  { slug: "nutrition-intake-form", key: "intake", updated: "2026-12-27", video: "addPatient", file: true },
  { slug: "arabic-food-calories", key: "calories", updated: "2026-12-27", file: true },
];

/** `picture`: the guide's screenshot goes under this section. */
export type GuideSection = { title: string; body?: string; items?: string[]; ordered?: boolean; picture?: { alt: string; caption: string } };
export type GuideQuestion = { q: string; a: string };

/** The PDF of a guide that has one. */
export function guideFile(guide: Guide, locale: string): string {
  return `/files/${guide.slug}-${locale}.pdf`;
}
