/** The check-in's questions as the server sends them. No imports, so `npm test` runs it as is. */

export type CheckinQuestion = {
  key: string;
  type: "single" | "multi" | "text";
  label: string;
  options: { value: string; label: string }[];
  max: number | null;
  required: boolean;
};
export type PendingCheckin = { id: number; due_on: string; questions: CheckinQuestion[] };
export type CheckinAnswers = Record<string, string | string[]>;

/** "None of these" (config/checkin.php) cannot be combined with another answer. */
const ALONE = "none";

export function toggleOption(chosen: string[], value: string, max: number | null): string[] {
  if (chosen.includes(value)) return chosen.filter((v) => v !== value);
  if (value === ALONE) return [ALONE];
  const rest = chosen.filter((v) => v !== ALONE);

  return max !== null && rest.length >= max ? rest : [...rest, value];
}
