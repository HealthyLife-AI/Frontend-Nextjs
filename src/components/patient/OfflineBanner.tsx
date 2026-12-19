"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/**
 * v1 has no offline queue: when the phone has no connection, say so plainly
 * at the top of every patient page, so a tap that cannot save is expected.
 */
export function OfflineBanner() {
  const t = useTranslations("patient");
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true
  );

  if (online) return null;

  return (
    <p role="status" className="mb-3 flex items-center gap-2 rounded-field bg-status-attention-bg px-3.5 py-2.5 text-sm font-medium text-status-attention-ink">
      <WifiOff size={18} strokeWidth={1.75} aria-hidden="true" />
      {t("offlineBanner")}
    </p>
  );
}
