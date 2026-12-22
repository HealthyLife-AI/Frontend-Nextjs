/** The patient's account screens. No imports, so `npm test` runs it as is. */

export const PASSWORD_RULES = ["length", "upper", "lower", "digit"] as const;
export type PasswordRule = (typeof PASSWORD_RULES)[number];

const RULES: Record<PasswordRule, RegExp> = { length: /^[\s\S]{8,}$/u, upper: /\p{Lu}/u, lower: /\p{Ll}/u, digit: /\p{N}/u };

/** Which of the server's rules (ChangePasswordRequest) the password still breaks. */
export function passwordProblems(password: string): PasswordRule[] {
  return PASSWORD_RULES.filter((rule) => !RULES[rule].test(password));
}

export type PatientNotice = { id: number; category: string; type: string; title: string; body: string; read_at: string | null; updated_at: string };

const BY_TYPE: [string, string][] = [
  ["quick_request", "/patient/care/requests"],
  ["checkin", "/patient/checkin"],
  ["appointment", "/patient/care"],
  ["review", "/patient/care/reviews"],
  ["proposal", "/patient/account/health"],
];
const BY_CATEGORY: Record<string, string> = { education: "/patient/care/posts", plan: "/patient/plan", measurements: "/patient/progress", nutritionist: "/patient/care" };

/** Where a tap on a notification goes. */
export function notificationPath(category: string, type: string): string {
  return BY_TYPE.find(([start]) => type.startsWith(start))?.[1] ?? BY_CATEGORY[category] ?? "/patient";
}

export type FoodPreference = { food_id: number; name_ar: string | null; name_en: string | null; source: "patient" | "nutritionist" };
export type FoodPreferenceLists = { likes: FoodPreference[]; dislikes: FoodPreference[] };

export type HealthRecords = {
  goal: { goal_type: string; target_weight_kg: number | null; target_date: string | null } | null;
  medications: { id: number; name: string; dose: string | null; frequency: string | null; timing: string | null }[];
  allergies: { id: number; group: string; other_text: string | null; label: string; class: string }[];
};
