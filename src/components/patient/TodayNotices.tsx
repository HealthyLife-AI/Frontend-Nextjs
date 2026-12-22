"use client";

import { CalendarClock, ClipboardCheck, Lightbulb, ListChecks } from "lucide-react";
import { useTranslations } from "next-intl";
import { getAppointments, getCheckin, getPosts, getReviews } from "@/lib/patient/api";
import { appointmentIsSoon } from "@/lib/patient/care";
import { useAppointmentTime } from "./AppointmentCard";
import { CARD, PatientRow } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";

/** What is waiting for the patient today; nothing at all when nothing is. */
export function TodayNotices() {
  const t = useTranslations("patient");
  const time = useAppointmentTime();
  const checkin = usePatientQuery("checkin", getCheckin).data;
  const appointment = usePatientQuery("appointments", getAppointments).data?.[0];
  const review = usePatientQuery("reviews", getReviews).data?.find((r) => r.acknowledged_at === null);
  const post = usePatientQuery("posts", getPosts).data?.find((p) => !p.is_read);
  const soon = appointment && appointmentIsSoon(appointment.starts_at, new Date()) ? time(appointment.starts_at) : null;

  if (!checkin && !soon && !review && !post) return null;

  return (
    <div className={`${CARD} divide-y divide-divider`}>
      {soon && <PatientRow href="/patient/care" icon={CalendarClock} title={t("appointments.next")} subtitle={t("appointments.summary", { day: soon.day, time: soon.clock })} />}
      {checkin && <PatientRow href="/patient/checkin" icon={ClipboardCheck} title={t("checkin.title")} subtitle={t("checkin.waiting")} />}
      {review && <PatientRow href="/patient/care/reviews" icon={ListChecks} title={t("reviews.new")} subtitle={review.note ?? undefined} />}
      {post && <PatientRow href="/patient/care/posts" icon={Lightbulb} title={t("posts.newOne")} subtitle={post.title} />}
    </div>
  );
}
