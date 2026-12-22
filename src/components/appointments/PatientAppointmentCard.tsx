"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarClock } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { useRemembered } from "@/components/ui/useRemembered";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { BookAppointmentDialog } from "@/components/appointments/BookAppointmentDialog";
import { RescheduleDialog } from "@/components/appointments/RescheduleDialog";
import { useClinicZone } from "@/components/appointments/useClinicZone";
import { ZoneNote } from "@/components/appointments/ZoneNote";
import { listPatientAppointments, type Appointment } from "@/lib/appointments/api";

/**
 * The patient's next booked appointment, with «تغيير الموعد» (B9). Without
 * one, offers «حجز موعد» instead — booking is otherwise only possible from
 * the patient's own app, so this is the only way to get one on the books
 * from the dashboard before that app exists.
 */
export function PatientAppointmentCard({ subscriberId, subscriberName, readOnly }: { subscriberId: string; subscriberName: string; readOnly: boolean }) {
  const t = useTranslations("appointments");
  const locale = useLocale();
  const { authorizedFetch } = useAuth();
  const zone = useClinicZone();
  // undefined while it loads, so "no appointment" is never shown before the answer.
  const [next, setNext] = useRemembered<Appointment | null | undefined>(`client:${subscriberId}:appointment`, undefined);
  const [moving, setMoving] = useState<Appointment | null>(null);
  const [booking, setBooking] = useState(false);

  const load = useCallback(async () => {
    const from = new Date();
    const to = new Date(Date.now() + 31 * 86400000);
    const r = await listPatientAppointments(authorizedFetch, subscriberId, from.toISOString().slice(0, 10), to.toISOString().slice(0, 10));
    if (r.ok) setNext(r.data.find((a) => a.status === "booked" && new Date(a.starts_at).getTime() > Date.now()) ?? null);
    else setNext((current) => current ?? null);
  }, [authorizedFetch, subscriberId, setNext]);

  useEffect(() => {
     
    load();
  }, [load]);

  if (next === undefined) return <Skeleton rows={1} rowClass="h-24 rounded-panel" />;

  if (!next) {
    if (readOnly) return null;

    return (
      <section className="flex items-center justify-between gap-3 rounded-panel border border-border/70 bg-card p-5 shadow-panel">
        <div className="flex items-start gap-3">
          <CalendarClock size={20} className="mt-0.5 text-ink-muted" aria-hidden="true" />
          <p className="text-sm text-ink-muted">{t("empty")}</p>
        </div>
        <Button variant="secondary" onClick={() => setBooking(true)}>
          {t("bookButton")}
        </Button>
        <BookAppointmentDialog
          key={booking ? "open" : "closed"}
          open={booking}
          subscriber={{ id: subscriberId, name: subscriberName }}
          onClose={() => setBooking(false)}
          onDone={() => {
            setBooking(false);
            load();
          }}
        />
      </section>
    );
  }

  const when = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: zone ?? undefined }).format(new Date(next.starts_at));

  return (
    <section className="flex flex-col gap-3 rounded-panel border border-border/70 bg-card p-5 shadow-panel sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <CalendarClock size={20} className="mt-0.5 text-primary" aria-hidden="true" />
        <div>
          <h2 className="text-base font-bold text-ink">{t("nextTitle")}</h2>
          <p className="text-sm text-ink-muted">
            {when} · {t(`type.${next.type}`)} · {t(`channel.${next.channel}`)}
          </p>
          <ZoneNote zone={zone} />
        </div>
      </div>
      {!readOnly && (
        <Button variant="secondary" onClick={() => setMoving(next)}>
          {t("rescheduleButton")}
        </Button>
      )}
      <RescheduleDialog
        appointment={moving}
        onClose={() => setMoving(null)}
        onDone={() => {
          setMoving(null);
          load();
        }}
      />
    </section>
  );
}
