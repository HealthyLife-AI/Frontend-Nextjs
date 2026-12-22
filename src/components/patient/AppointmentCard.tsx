"use client";

import { useState } from "react";
import { CalendarClock, MessageCircle, Phone, Video } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Link } from "@/i18n/navigation";
import { cancelAppointment } from "@/lib/patient/api";
import { clinicTime, type Appointment } from "@/lib/patient/care";
import { formatClock, formatDay } from "@/lib/patient/names";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD } from "./PatientUi";
import { useSaver } from "./useSaver";

const CHANNEL = { whatsapp: MessageCircle, phone: Phone, video: Video };

/** The day and hour of an appointment, on the clinic's clock. */
export function useAppointmentTime() {
  const locale = useLocale();
  return (iso: string) => {
    const at = clinicTime(iso);
    return { day: formatDay(new Date(`${at.date}T12:00:00`), locale), clock: formatClock(at, locale) };
  };
}

/** The booked appointment, with joining, moving and cancelling; or the way to book one. */
export function AppointmentCard({ appointment, onChanged }: { appointment: Appointment | undefined; onChanged: () => void }) {
  const t = useTranslations("patient.appointments");
  const time = useAppointmentTime();
  const { patientFetch } = usePatientAuth();
  const { save, saving } = useSaver();
  const [confirming, setConfirming] = useState(false);

  if (!appointment) {
    return (
      <section className={`${CARD} flex items-center gap-3 p-4`}>
        <CalendarClock size={24} strokeWidth={1.6} className="shrink-0 text-mkt-teal-deep" aria-hidden="true" />
        <p className="flex-1 text-sm text-ink-soft">{t("none")}</p>
        <Link href="/patient/care/book" className="flex min-h-11 items-center rounded-field bg-mkt-mint-bg px-4 text-sm font-semibold text-mkt-teal-deep">
          {t("book")}
        </Link>
      </section>
    );
  }

  const { day, clock } = time(appointment.starts_at);
  const Channel = CHANNEL[appointment.channel];

  async function cancel() {
    const done = await save(() => cancelAppointment(patientFetch, appointment!.id), t("cancelled"), (error) => (error.code === "appointment_locked" ? t("locked") : null));
    setConfirming(false);
    if (done) onChanged();
  }

  return (
    <section className={`${CARD} flex flex-col gap-4 p-5`}>
      <div>
        <p className="text-xs font-semibold text-mkt-teal-deep">{t("next")}</p>
        <h2 className="mt-1 text-lg font-bold text-ink">{day}</h2>
        <p className="text-ink">{t("at", { time: clock })}</p>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-muted">
          <Channel size={16} strokeWidth={1.75} aria-hidden="true" />
          {t(`types.${appointment.type}`)} · {t(`channels.${appointment.channel}`)}
        </p>
      </div>
      {appointment.meeting_link && (
        <a href={appointment.meeting_link} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-field bg-gradient-to-br from-primary to-mkt-teal-deep text-sm font-semibold text-white shadow-brand">
          <Video size={18} strokeWidth={1.75} aria-hidden="true" />
          {t("join")}
        </a>
      )}
      <div className="flex gap-2">
        <Link href={`/patient/care/book?change=${appointment.id}`} className="flex min-h-11 flex-1 items-center justify-center rounded-field border border-primary/40 text-sm font-semibold text-mkt-teal-deep active:bg-mkt-mint-bg">
          {t("change")}
        </Link>
        <Button type="button" variant="ghost" onClick={() => setConfirming(true)} className="flex-1">
          {t("cancel")}
        </Button>
      </div>
      <Dialog open={confirming} onClose={() => setConfirming(false)} title={t("cancelTitle")} busy={saving}>
        <p className="text-sm text-ink-soft">{t("cancelBody", { day, time: clock })}</p>
        <div className="mt-5 flex gap-2">
          <Button type="button" variant="secondary" onClick={() => setConfirming(false)} disabled={saving} className="flex-1">
            {t("keep")}
          </Button>
          <Button type="button" onClick={cancel} isLoading={saving} className="flex-1">
            {t("cancelConfirm")}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
