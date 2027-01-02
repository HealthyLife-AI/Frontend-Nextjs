"use client";

import { Clock, Lightbulb, ListChecks, MessageCircle, MessagesSquare } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { bareName } from "@/lib/format/text";
import { getAppointments, getNutritionist, getPosts, getRequests, getReviews } from "@/lib/patient/api";
import { openTasks, REQUEST_REASONS, whatsappUrl } from "@/lib/patient/care";
import { AppointmentCard } from "./AppointmentCard";
import { CARD, CountBadge, PatientError, PatientRow, PatientSkeleton, PatientTitle } from "./PatientUi";
import { REASON_ICONS } from "./reasonIcons";
import { usePatientQuery } from "./usePatientQuery";

/** Everything between the patient and the nutritionist: a quick request first, then the appointment, notes and tips. */
export function Care() {
  const t = useTranslations("patient");
  const nutritionist = usePatientQuery("nutritionist", getNutritionist);
  const appointments = usePatientQuery("appointments", getAppointments);
  const reviews = usePatientQuery("reviews", getReviews);
  const posts = usePatientQuery("posts", getPosts);
  const requests = usePatientQuery("requests", getRequests);

  if (nutritionist.data === undefined) return nutritionist.error ? <PatientError error={nutritionist.error} onRetry={nutritionist.reload} /> : <PatientSkeleton hero />;

  const { name, specialty, clinic_name: clinic, reply_hours: hours, whatsapp_number: number } = nutritionist.data;
  const whatsapp = whatsappUrl(number);

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("nav.care")} />

      <section className={`${CARD} flex flex-col gap-4 p-5`}>
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-mkt-teal-deep text-xl font-bold text-white">
            {bareName(name).charAt(0)}
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-ink">{name}</h2>
            <p className="text-sm text-ink-muted">{[specialty, clinic].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        {hours && (
          <p className="flex items-center gap-2 text-sm text-ink-soft">
            <Clock size={16} strokeWidth={1.75} className="text-ink-muted" aria-hidden="true" />
            {t("care.replyHours", { hours })}
          </p>
        )}
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-field border border-primary/40 text-sm font-semibold text-mkt-teal-deep active:bg-mkt-mint-bg">
            <MessageCircle size={18} strokeWidth={1.75} aria-hidden="true" />
            {t("care.whatsapp")}
          </a>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-sm font-bold text-ink-soft">{t("care.happened")}</h2>
        <ul className="grid grid-cols-2 gap-2">
          {REQUEST_REASONS.map((reason) => {
            const Icon = REASON_ICONS[reason];
            return (
              <li key={reason} className="last:col-span-2">
                <Link href={`/patient/care/requests?reason=${reason}`} className={`${CARD} flex h-full min-h-14 items-center gap-2.5 px-3.5 py-3 text-sm font-semibold text-ink active:bg-canvas`}>
                  <Icon size={20} strokeWidth={1.75} className="shrink-0 text-mkt-teal-deep" aria-hidden="true" />
                  {t(`requests.reasons.${reason}`)}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {appointments.data && <AppointmentCard appointment={appointments.data[0]} onChanged={appointments.reload} />}

      <div className={`${CARD} divide-y divide-divider`}>
        <PatientRow
          href="/patient/care/reviews"
          icon={ListChecks}
          title={t("reviews.title")}
          subtitle={t("reviews.subtitle")}
          badge={<CountBadge count={openTasks(reviews.data ?? [])} label={t("reviews.openTasks")} />}
        />
        <PatientRow
          href="/patient/care/requests"
          icon={MessagesSquare}
          title={t("requests.mine")}
          subtitle={requests.data?.some((r) => r.status === "open") ? t("requests.waiting") : t("requests.subtitle")}
        />
        <PatientRow
          href="/patient/care/posts"
          icon={Lightbulb}
          title={t("posts.title")}
          subtitle={t("posts.subtitle")}
          badge={<CountBadge count={(posts.data ?? []).filter((p) => !p.is_read).length} label={t("posts.unread")} />}
        />
      </div>
    </main>
  );
}
