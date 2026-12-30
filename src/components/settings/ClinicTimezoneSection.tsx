"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Clock } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { ZoneSelect } from "@/components/settings/ZoneSelect";
import { getNutritionistProfile } from "@/lib/nutritionists/api";
import { browserZone, saveClinicTimezone, zoneChoices } from "@/lib/timezones/api";
import { intoView } from "@/lib/intoView";

/**
 * X-01 (audit §10b): the clinic zone. A patient whose phone hasn't sent its zone, and who
 * has no override, lives in it: it decides their "today". Until it is saved the picker
 * starts on this browser's zone and says it isn't saved yet.
 */
export function ClinicTimezoneSection() {
  const t = useTranslations("timezones");
  const { authorizedFetch } = useAuth();

  const [saved, setSaved] = useState<string | null | undefined>(undefined);
  const [zone, setZone] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getNutritionistProfile(authorizedFetch).then((r) => {
      if (cancelled || !r.ok) return;
      const current = r.data.timezone ?? null;
      setSaved(current);
      setZone(current ?? browserZone() ?? "");
    });
    return () => {
      cancelled = true;
    };
  }, [authorizedFetch]);

  if (saved === undefined) return null;

  async function save() {
    setBusy(true);
    setMessage(null);
    const r = await saveClinicTimezone(authorizedFetch, zone || null);
    setBusy(false);
    if (!r.ok) {
      setMessage({ ok: false, text: r.error.errors?.timezone?.[0] ?? t("saveFailed") });
      return;
    }
    setSaved(r.data.timezone);
    setMessage({ ok: true, text: t("saved") });
  }

  return (
    <SettingsSection
      id="timezone"
      icon={Clock}
      title={t("clinicTitle")}
      description={t("clinicHelper")}
      footerStatus={
        message ? (
          <span ref={message.ok ? undefined : intoView} role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-status-on-track-ink" : "text-status-late-ink"}`}>
            {message.text}
          </span>
        ) : saved === null ? (
          <span className="text-sm text-ink-muted">{t("notSaved")}</span>
        ) : undefined
      }
      footerAction={
        <Button onClick={save} isLoading={busy} disabled={!zone || zone === saved}>
          {t("save")}
        </Button>
      }
    >
      <ZoneSelect id="clinic-timezone" label={t("clinicLabel")} value={zone} zones={zoneChoices(saved, browserZone())} onChange={setZone} />
    </SettingsSection>
  );
}
