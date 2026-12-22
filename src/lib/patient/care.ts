/** The patient's side of the follow-up: contact, requests, appointments, reviews. No imports, so `npm test` runs it as is. */

export const REQUEST_REASONS = ["special_occasion", "food_unavailable", "craving", "cannot_continue", "other"] as const;
export type RequestReason = (typeof REQUEST_REASONS)[number];
export const APPOINTMENT_TYPES = ["follow_up", "results_review", "quick_consult"] as const;
export type AppointmentType = (typeof APPOINTMENT_TYPES)[number];
export type AppointmentChannel = "whatsapp" | "phone" | "video";

export type Nutritionist = { name: string; clinic_name: string | null; specialty: string | null; whatsapp_number: string | null; bio: string | null; reply_hours: string | null };
export type QuickRequest = { id: number; reason: RequestReason; note: string | null; occasion_date: string | null; status: "open" | "answered" | "closed"; response: string | null; created_at: string };
export type Appointment = { id: number; type: AppointmentType; channel: AppointmentChannel; starts_at: string; note: string | null; meeting_link: string | null };
export type Slots = { video_available: boolean; days: { date: string; times: string[] }[] };
export type Post = { id: number; title: string; body: string; published_at: string | null; pinned: boolean; is_read: boolean };
export type ReviewTask = { id: number; title: string; done_at: string | null };
export type Review = { id: number; rating: "on_track" | "small_adjustment" | "review_together"; note: string | null; key_points: string[]; tasks: ReviewTask[]; acknowledged_at: string | null; created_at: string };

/** The clinic's wall clock: the server sends times with the clinic's own offset, so they are read as written. */
export function clinicTime(iso: string): { date: string; hour: number; minute: number } {
  return { date: iso.slice(0, 10), hour: Number(iso.slice(11, 13)), minute: Number(iso.slice(14, 16)) };
}

export function whatsappUrl(number: string | null): string | null {
  const digits = (number ?? "").replace(/\D/g, "");

  return digits ? `https://wa.me/${digits}` : null;
}

export function appointmentIsSoon(startsAt: string, now: Date): boolean {
  return new Date(startsAt).getTime() - now.getTime() <= 48 * 3_600_000;
}

export function openTasks(reviews: { tasks: { done_at: string | null }[] }[]): number {
  return reviews.reduce((sum, review) => sum + review.tasks.filter((task) => task.done_at === null).length, 0);
}
