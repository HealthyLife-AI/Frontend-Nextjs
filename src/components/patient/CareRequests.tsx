"use client";

import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MessagesSquare } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { getRequests, sendRequest } from "@/lib/patient/api";
import { REQUEST_REASONS, type RequestReason } from "@/lib/patient/care";
import { formatShortDate } from "@/lib/patient/names";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, Chip, PatientEmpty, PatientError, PatientSkeleton, PatientTitle, TEXTAREA } from "./PatientUi";
import { REASON_ICONS } from "./reasonIcons";
import { usePatientQuery } from "./usePatientQuery";
import { useSaver } from "./useSaver";
import { useToday } from "./useToday";

/** Send the nutritionist a quick request, and read the answers to earlier ones. */
export function CareRequests() {
  const t = useTranslations("patient.requests");
  const locale = useLocale();
  const requests = usePatientQuery("requests", getRequests);

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("title")} back="/patient/care" />
      <RequestForm onSent={requests.reload} />
      <h2 className="px-1 pt-2 text-sm font-bold text-ink-soft">{t("mine")}</h2>
      {requests.loading && <PatientSkeleton rows={2} />}
      {!requests.data && requests.error && <PatientError error={requests.error} onRetry={requests.reload} />}
      {requests.data?.length === 0 && <PatientEmpty icon={MessagesSquare} title={t("empty")} />}
      {requests.data?.map((request) => (
        <article key={request.id} className={`${CARD} flex flex-col gap-2 p-4`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-ink">{t(`reasons.${request.reason}`)}</h3>
            <Badge tone={request.status === "answered" ? "success" : request.status === "open" ? "warning" : "neutral"}>{t(`status.${request.status}`)}</Badge>
          </div>
          {request.note && <p className="text-sm text-ink-soft">{request.note}</p>}
          {request.response && (
            <div className="rounded-field bg-mkt-mint-bg p-3">
              <p className="text-xs font-bold text-mkt-teal-deep">{t("answer")}</p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink">{request.response}</p>
            </div>
          )}
          <p className="text-xs text-ink-muted">{formatShortDate(request.created_at, locale)}</p>
        </article>
      ))}
    </main>
  );
}

function RequestForm({ onSent }: { onSent: () => void }) {
  const t = useTranslations("patient.requests");
  const { patientFetch } = usePatientAuth();
  const { save, saving } = useSaver();
  const today = useToday();
  const asked = useSearchParams().get("reason");
  const [reason, setReason] = useState<RequestReason | null>(REQUEST_REASONS.find((r) => r === asked) ?? null);
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!reason) return;
    const body = { reason, note: note.trim() || null, occasion_date: reason === "special_occasion" && date ? date : null };
    if (await save(() => sendRequest(patientFetch, body), t("sent"), (error) => (error.code === "quick_request_limit" ? t("limit") : null))) {
      setReason(null);
      setNote("");
      setDate("");
      onSent();
    }
  }

  return (
    <form onSubmit={submit} className={`${CARD} flex flex-col gap-4 p-5`}>
      <div role="group" aria-label={t("question")} className="flex flex-wrap gap-2">
        {REQUEST_REASONS.map((option) => {
          const Icon = REASON_ICONS[option];
          return (
            <Chip key={option} active={option === reason} onClick={() => setReason(option)}>
              <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
              {t(`reasons.${option}`)}
            </Chip>
          );
        })}
      </div>
      {reason === "special_occasion" && (
        <label className="flex flex-col gap-2 text-sm font-bold text-ink">
          {t("date")}
          <input
            type="date"
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-12 rounded-field border border-border bg-canvas/60 px-3 text-base font-normal text-ink outline-none focus:border-primary"
          />
        </label>
      )}
      <label className="flex flex-col gap-2 text-sm font-bold text-ink">
        {t("note")}
        <textarea rows={3} maxLength={280} value={note} onChange={(e) => setNote(e.target.value)} placeholder={reason ? t(`hints.${reason}`) : t("hints.other")} className={TEXTAREA} />
      </label>
      <Button type="submit" isLoading={saving} disabled={!reason} className="h-13 w-full text-base">
        {t("send")}
      </Button>
      <p className="text-xs leading-relaxed text-ink-muted">{t("urgent")}</p>
    </form>
  );
}
