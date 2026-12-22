"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import type { ClientStatus, LiveAdherenceStatus } from "@/lib/clients/types";
import { adherenceDisplay } from "@/lib/firstRun/pending";

const TONES = {
  stable: "success",
  declining: "warning",
  stopped_logging: "danger",
} as const;

/**
 * BR-14: the label states a direction, never a verdict on the client.
 * `stable` is deliberately "success"-toned even when the underlying rate
 * is modest — holding steady is not a problem to flag, and the rate
 * itself is shown as context elsewhere (AdherenceHeadline), not here.
 */
export function AdherenceBadge({ status, clientStatus }: { status: LiveAdherenceStatus; clientStatus?: ClientStatus }) {
  const t = useTranslations("adherence");
  const shown = clientStatus === undefined ? status : adherenceDisplay(clientStatus, status);

  if (shown === "awaiting_first_login") {
    return <Badge tone="neutral">{t("awaiting_first_login")}</Badge>;
  }

  // Null is the stored form of the same answer: no direction can be claimed.
  if (shown === null || shown === "insufficient_data") {
    return <Badge tone="neutral">{t("insufficient_data")}</Badge>;
  }

  return <Badge tone={TONES[shown]}>{t(shown)}</Badge>;
}
