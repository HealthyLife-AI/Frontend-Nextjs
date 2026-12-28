import { CloudOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { NextStepEmpty } from "@/components/ui/NextStepEmpty";

/**
 * In place of the dashboard when a page load could not check the session
 * because the server did not answer. Not the login page: nobody refused this
 * session, so trying again goes on with it once the server is back.
 */
export function ServerUnreachable({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("auth.unreachable");

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <div role="alert" className="w-full max-w-md rounded-panel border border-border/70 bg-card px-6 py-12 shadow-panel">
        <NextStepEmpty icon={CloudOff} title={t("title")} body={t("body")} action={{ label: t("retry"), onClick: onRetry }} />
      </div>
    </main>
  );
}
