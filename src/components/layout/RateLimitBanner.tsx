"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { subscribeThrottle } from "@/lib/rateLimit";

/**
 * FE-16: says so when the API is throttling this nutritionist, so an empty
 * list is never read as "nothing here". While `authorizedFetch` waits and
 * retries it shows "retrying"; if a call still fails it says some data did
 * not load and offers a reload. It clears itself once a retry succeeds, and
 * the shell remounts it on every page. It says the same when a call failed
 * because the server did not answer while the session was being renewed.
 */
export function RateLimitBanner() {
  const t = useTranslations("rateLimit");
  const [state, setState] = useState<"retrying" | "failed" | "unreachable" | null>(null);

  useEffect(
    () =>
      subscribeThrottle((event) =>
        setState((current) => {
          if (event === "failed" || event === "unreachable") return event;
          if (current === "failed" || current === "unreachable") return current;
          return event === "retrying" ? "retrying" : null;
        })
      ),
    []
  );

  if (state === null) return null;

  return (
    <div
      role={state === "retrying" ? "status" : "alert"}
      className="flex flex-wrap items-center gap-3 rounded-field bg-status-attention-bg px-4 py-3 text-sm text-status-attention-ink"
    >
      <RefreshCw size={18} strokeWidth={1.75} aria-hidden="true" className={state === "retrying" ? "animate-spin" : ""} />
      <p className="flex-1">{t(state)}</p>
      {state !== "retrying" && (
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-control px-3 py-1.5 font-semibold underline-offset-2 hover:underline"
        >
          {t("reload")}
        </button>
      )}
    </div>
  );
}
