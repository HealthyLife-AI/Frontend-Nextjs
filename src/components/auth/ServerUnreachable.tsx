"use client";

import { useCallback, useState } from "react";
import { CloudOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { useRefreshWhileVisible } from "@/components/ui/useRefreshWhileVisible";

/**
 * A page was opened while the server was down or restarting. The reader is
 * still signed in, so they wait here instead of on the sign-in page. It keeps
 * asking while the page is on screen, and the page opens once the server answers.
 */
export function ServerUnreachable({ reconnect }: { reconnect: () => Promise<void> }) {
  const t = useTranslations("connection");
  const [asking, setAsking] = useState(false);

  const ask = useCallback(() => {
    setAsking(true);
    void reconnect().finally(() => setAsking(false));
  }, [reconnect]);
  useRefreshWhileVisible(ask, 20_000);

  return (
    <div role="alert" className="mx-auto flex w-full max-w-md flex-col items-center gap-3 rounded-panel bg-card px-6 py-10 text-center shadow-panel">
      <span className="flex size-14 items-center justify-center rounded-full bg-mkt-mint-bg text-mkt-teal-deep">
        <CloudOff size={26} strokeWidth={1.6} aria-hidden="true" />
      </span>
      <h1 className="text-lg font-bold text-ink">{t("title")}</h1>
      <p className="text-sm leading-relaxed text-ink-soft">{t("body")}</p>
      <Button onClick={ask} isLoading={asking} className="mt-2">
        {t("retry")}
      </Button>
    </div>
  );
}
