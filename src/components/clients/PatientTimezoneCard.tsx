"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Clock } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { ZoneSelect, zoneName } from "@/components/settings/ZoneSelect";
import { getPatientTimezone, savePatientTimezone, zoneChoices, type PatientTimezone } from "@/lib/timezones/api";

/**
 * X-01 (audit §10b): the zone this patient's days are cut in. Shows the zone in use and
 * where it comes from; an override is only needed when the phone's zone is wrong (a
 * patient travelling, a phone set to another country).
 */
export function PatientTimezoneCard({ subscriberId, readOnly }: { subscriberId: string; readOnly: boolean }) {
  const t = useTranslations("timezones");
  const { authorizedFetch } = useAuth();

  const [data, setData] = useState<PatientTimezone | null>(null);
  const [failed, setFailed] = useState(false);
  const [zone, setZone] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPatientTimezone(authorizedFetch, subscriberId).then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setData(r.data);
        setZone(r.data.timezone ?? "");
      } else setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [authorizedFetch, subscriberId]);

  if (failed) return <p className="text-sm text-danger">{t("loadFailed")}</p>;
  if (!data) return null;

  const source = data.timezone ? "override" : data.phone_timezone ? "phone" : data.clinic_timezone ? "clinic" : "server";

  async function save() {
    setBusy(true);
    setMessage(null);
    const r = await savePatientTimezone(authorizedFetch, subscriberId, zone || null);
    setBusy(false);
    if (!r.ok) {
      setMessage({ ok: false, text: r.error.errors?.timezone?.[0] ?? t("saveFailed") });
      return;
    }
    setData(r.data);
    setMessage({ ok: true, text: t("saved") });
  }

  return (
    <section className="flex flex-col gap-4 rounded-panel border border-border/70 bg-card p-5 shadow-panel">
      <div className="flex items-start gap-2">
        <Clock size={18} className="mt-0.5 text-primary" aria-hidden="true" />
        <div>
          <h2 className="text-base font-bold text-ink">{t("patientTitle")}</h2>
          <p className="text-sm text-ink-muted">{t("patientHelper")}</p>
        </div>
      </div>

      <p className="text-sm text-ink">
        {t("inUse", { zone: zoneName(t, data.effective_timezone) })} <span className="text-ink-muted">· {t(`source.${source}`)}</span>
      </p>

      <ZoneSelect
        id="patient-timezone"
        label={t("overrideLabel")}
        value={zone}
        zones={zoneChoices(data.timezone, data.phone_timezone, data.clinic_timezone)}
        emptyLabel={t("noOverride")}
        disabled={readOnly}
        onChange={setZone}
      />

      {message && (
        <p role={message.ok ? "status" : "alert"} className={`rounded-field px-3.5 py-2.5 text-sm ${message.ok ? "bg-status-on-track-bg text-status-on-track-ink" : "bg-status-late-bg text-status-late-ink"}`}>
          {message.text}
        </p>
      )}

      {!readOnly && (
        <div className="flex justify-end">
          <Button onClick={save} isLoading={busy} disabled={zone === (data.timezone ?? "")}>
            {t("save")}
          </Button>
        </div>
      )}
    </section>
  );
}
