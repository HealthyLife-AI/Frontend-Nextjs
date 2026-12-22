"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarX, MessageCircle, Phone, Video } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { useRouter } from "@/i18n/navigation";
import { bookAppointment, getAppointments, getSlots, moveAppointment } from "@/lib/patient/api";
import { APPOINTMENT_TYPES, clinicTime, type Appointment, type AppointmentChannel, type AppointmentType } from "@/lib/patient/care";
import { formatClock, formatWeekday } from "@/lib/patient/names";
import { useAppointmentTime } from "./AppointmentCard";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, Chip, PatientEmpty, PatientError, PatientSkeleton, PatientTitle, TEXTAREA } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";
import { useSaver } from "./useSaver";

/** Pick a free time and confirm it, or move the booked appointment (`?change=id`, where only the time changes). */
export function BookAppointment() {
  const t = useTranslations("patient.appointments");
  const appointments = usePatientQuery("appointments", getAppointments);
  const change = Number(useSearchParams().get("change"));

  if (appointments.data === undefined) return appointments.error ? <PatientError error={appointments.error} onRetry={appointments.reload} /> : <PatientSkeleton rows={4} />;
  const moving = appointments.data.find((a) => a.id === change);

  return (
    <main className="flex flex-1 flex-col gap-4 pb-32">
      <PatientTitle title={moving ? t("changeTitle") : t("bookTitle")} subtitle={t("clinicTime")} back="/patient/care" />
      <Picker moving={moving} onBooked={appointments.reload} />
    </main>
  );
}

const CHANNELS = [
  { value: "whatsapp", icon: MessageCircle },
  { value: "phone", icon: Phone },
  { value: "video", icon: Video },
] as const;

function Picker({ moving, onBooked }: { moving?: Appointment; onBooked: () => Promise<void> }) {
  const t = useTranslations("patient.appointments");
  const locale = useLocale();
  const router = useRouter();
  const time = useAppointmentTime();
  const { patientFetch } = usePatientAuth();
  const { save, saving } = useSaver();
  const [type, setType] = useState<AppointmentType>(moving?.type ?? "follow_up");
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [channel, setChannel] = useState<AppointmentChannel>("whatsapp");
  const [note, setNote] = useState("");
  const slots = usePatientQuery(`slots:${type}`, (fetcher) => getSlots(fetcher, type));
  const days = slots.data?.days.filter((d) => d.times.length > 0) ?? [];
  const day = days.find((d) => d.date === date) ?? days[0];
  // A refresh may have taken the chosen time away.
  const chosen = slot && day?.times.includes(slot) ? slot : null;

  async function confirm() {
    if (!chosen) return;
    const send = () => (moving ? moveAppointment(patientFetch, moving.id, chosen) : bookAppointment(patientFetch, { type, starts_at: chosen, channel, note: note.trim() || null }));
    const saved = await save(send, moving ? t("moved") : t("booked"), (error) => {
      if (error.code === "slot_taken" || error.code === "slot_unavailable") return t("taken");
      if (error.code === "appointment_locked") return t("locked");
      if (error.code === "appointment_exists") return t("exists");
      return null;
    });
    if (saved) {
      await onBooked();
      router.push("/patient/care");
    } else {
      setSlot(null);
      slots.reload();
    }
  }

  return (
    <>
      {!moving && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-sm font-bold text-ink-soft">{t("typeLabel")}</h2>
          <div className="flex flex-wrap gap-2">
            {APPOINTMENT_TYPES.map((option) => (
              <Chip
                key={option}
                active={option === type}
                onClick={() => {
                  setType(option);
                  setSlot(null);
                }}
              >
                {t(`types.${option}`)}
              </Chip>
            ))}
          </div>
        </section>
      )}

      {slots.loading && <PatientSkeleton rows={2} />}
      {!slots.data && slots.error && <PatientError error={slots.error} onRetry={slots.reload} />}
      {slots.data && !day && <PatientEmpty icon={CalendarX} title={t("noSlots")} body={t("noSlotsBody")} />}
      {day && (
        <section className="flex flex-col gap-3">
          <h2 className="px-1 text-sm font-bold text-ink-soft">{t("timeLabel")}</h2>
          <div role="group" aria-label={t("dayLabel")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {days.map(({ date: iso }) => {
              const at = new Date(`${iso}T12:00:00`);
              const active = iso === day.date;
              return (
                <button
                  key={iso}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setDate(iso);
                    setSlot(null);
                  }}
                  className={`flex min-h-16 min-w-16 shrink-0 flex-col items-center justify-center rounded-field px-2 text-xs ${active ? "bg-gradient-to-br from-primary to-mkt-teal-deep font-semibold text-white" : "bg-card text-ink-muted"}`}
                >
                  {formatWeekday(at, locale)}
                  <span className={`text-lg font-bold ${active ? "text-white" : "text-ink"}`}>{at.getDate()}</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {day.times.map((iso) => (
              <Chip key={iso} active={iso === chosen} onClick={() => setSlot(iso)}>
                {formatClock(clinicTime(iso), locale)}
              </Chip>
            ))}
          </div>
        </section>
      )}

      {day && !moving && (
        <section className={`${CARD} flex flex-col gap-4 p-5`}>
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-bold text-ink">{t("channelLabel")}</h2>
            <div className="flex flex-wrap gap-2">
              {CHANNELS.filter(({ value }) => value !== "video" || slots.data?.video_available).map(({ value, icon: Icon }) => (
                <Chip key={value} active={value === channel} onClick={() => setChannel(value)}>
                  <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                  {t(`channels.${value}`)}
                </Chip>
              ))}
            </div>
          </div>
          <label className="flex flex-col gap-2 text-sm font-bold text-ink">
            {t("note")}
            <textarea rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={TEXTAREA} />
          </label>
        </section>
      )}

      {day && (
        <div className="fixed inset-x-0 bottom-0 border-t border-border bg-card/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
          <div className="mx-auto flex max-w-[448px] flex-col gap-2">
            <p aria-live="polite" className="text-center text-sm text-ink-soft">
              {chosen ? t("summary", { day: time(chosen).day, time: time(chosen).clock }) : t("pickTime")}
            </p>
            <Button type="button" onClick={confirm} isLoading={saving} disabled={!chosen} className="h-13 w-full text-base">
              {moving ? t("confirmMove") : t("confirm")}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
