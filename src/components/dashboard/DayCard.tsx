"use client";

import { ChevronLeft, MessageSquareText, Phone, Plus, Video } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useClinicZone } from "@/components/appointments/useClinicZone";
import { ZoneNote } from "@/components/appointments/ZoneNote";
import { DaySky } from "@/components/dashboard/DaySky";
import { Skeleton } from "@/components/ui/Skeleton";
import { useMinute } from "@/components/ui/useMinute";
import type { Appointment } from "@/lib/appointments/api";
import { dayArc } from "@/lib/home/day";
import { zoneOffset } from "@/lib/timezones/api";

const CHANNEL_ICON = { whatsapp: MessageSquareText, phone: Phone, video: Video };

type Props = {
  /** Today's and the coming ones; null while they load. */
  appointments: Appointment[] | null;
  onBook: () => void;
};

/** «يومك»: the day as the sun crosses it, and the appointment that comes next. */
export function DayCard({ appointments, onBook }: Props) {
  const t = useTranslations("dashboardHome.day");
  const tAppointments = useTranslations("appointments");
  const locale = useLocale();
  const now = useMinute();
  const clinicZone = useClinicZone();
  const zone = clinicZone ?? undefined;
  const arc = clinicZone === undefined ? null : dayArc({ now, zone, appointments: appointments ?? [] });

  const language = locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB";
  const time = new Intl.DateTimeFormat(language, { hour: locale === "ar" ? "numeric" : "2-digit", minute: "2-digit", timeZone: zone });
  const day = new Intl.DateTimeFormat(language, { weekday: "long", day: "numeric", month: "long", timeZone: zone });
  const hourOnly = new Intl.DateTimeFormat(language, { ...(locale === "ar" ? { hour: "numeric" } : { hour: "2-digit", minute: "2-digit" }), timeZone: "UTC" });

  const loaded = arc !== null && appointments !== null;
  const rows = !loaded ? [] : arc.leftToday.length > 0 ? arc.leftToday.slice(0, 2) : arc.next ? [arc.next] : [];

  /** Close enough to count in minutes: «بعد 25 دقيقة», or «الآن» once it has started. */
  const soon = (a: Appointment) => {
    const minutes = Math.ceil((Date.parse(a.starts_at) - now.getTime()) / 60_000);
    if (minutes <= 0) return t("now");
    return minutes <= 60 ? t("in", { count: minutes, minutes: String(minutes) }) : null;
  };

  return (
    <section aria-labelledby="day-title" className="relative flex min-w-0 flex-col overflow-hidden rounded-panel border border-border/70 bg-card shadow-panel">
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 p-4 sm:px-5">
        <h2 id="day-title" className="text-base font-bold text-ink">
          {t("title")}
        </h2>
        <Link href="/dashboard/appointments" className="tap inline-flex items-center gap-0.5 text-[13px] font-bold text-mkt-teal-deep hover:underline">
          {loaded && arc.today > 0 ? t("count", { count: arc.today, number: String(arc.today) }) : t("all")}
          <ChevronLeft size={16} strokeWidth={2} className="ltr:rotate-180" aria-hidden="true" />
        </Link>
      </div>

      <DaySky
        arc={arc}
        hour={(hour) => hourOnly.format(Date.UTC(2026, 0, 1, hour))}
        nextTime={arc?.leftToday[0] ? time.format(new Date(arc.leftToday[0].starts_at)) : null}
        about={(id) => {
          const a = appointments?.find((appointment) => appointment.id === id);
          return a ? `${time.format(new Date(a.starts_at))} · ${a.patient?.name ?? ""}` : "";
        }}
      />

      <div className="flex flex-1 flex-col justify-center gap-1 p-2.5 sm:p-3">
        {!loaded && <Skeleton rows={1} />}

        {loaded && arc.leftToday.length === 0 && (
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2">
            <p className="text-sm text-ink-soft">{t(arc.today > 0 ? "over" : "none")}</p>
            <button type="button" onClick={onBook} className="tap inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">
              <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
              {tAppointments("bookButton")}
            </button>
          </div>
        )}

        {rows.map((a, i) => {
          const Icon = CHANNEL_ICON[a.channel];
          const start = new Date(a.starts_at);
          const when = arc?.leftToday.length ? soon(a) : null;
          return (
            <Link
              key={a.id}
              href={`/dashboard/patients/${a.patient?.id}`}
              className={`flex min-h-14 items-center gap-3 rounded-field px-2 py-2 transition-colors hover:bg-mkt-mint-bg/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${i > 0 ? "max-lg:hidden" : ""}`}
            >
              <span className="flex w-[4.75rem] shrink-0 flex-col whitespace-nowrap">
                <span className="text-[15px] font-extrabold tabular-nums text-ink">{time.format(start)}</span>
                {when && <span className="text-xs font-bold text-mkt-teal-deep">{when}</span>}
              </span>
              <span className="flex min-w-0 flex-1 flex-col border-s-2 border-mkt-mint-border ps-3">
                <span className="break-words text-sm font-bold text-ink">{a.patient?.name}</span>
                <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-muted">
                  {arc?.leftToday.length === 0 && <span className="font-semibold text-ink-soft">{day.format(start)} ·</span>}
                  <Icon size={13} strokeWidth={1.75} aria-hidden="true" />
                  {tAppointments(`type.${a.type}`)} · {tAppointments(`channel.${a.channel}`)}
                </span>
              </span>
            </Link>
          );
        })}

        {/* X-01: times are the clinic's. Said here only to a reader whose own clock differs. */}
        {rows.length > 0 && zone && zoneOffset(zone) !== zoneOffset(Intl.DateTimeFormat().resolvedOptions().timeZone) && (
          <div className="px-2 pb-1">
            <ZoneNote zone={zone} />
          </div>
        )}
      </div>
    </section>
  );
}
