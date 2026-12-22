"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import type { ApiError, ApiResult } from "@/lib/api";
import { usePatientToast } from "./PatientToast";

/**
 * Runs one save: a spinner while it is out, a confirmation when it worked,
 * and a plain reason when it did not. `explain` words a refusal the screen
 * knows; anything else gets the general message. Returns whether it saved.
 */
export function useSaver() {
  const t = useTranslations("patient.saving");
  const show = usePatientToast();
  const [saving, setSaving] = useState(false);

  const save = useCallback(
    async (send: () => Promise<ApiResult<unknown>>, done: string, explain?: (error: ApiError, status: number) => string | null): Promise<boolean> => {
      setSaving(true);
      try {
        const result = await send();
        if (result.ok) show({ tone: "ok", text: done });
        else show({ tone: "error", text: explain?.(result.error, result.status) ?? t(result.status === 429 ? "tooMany" : "failed") });
        return result.ok;
      } catch {
        show({ tone: "error", text: navigator.onLine ? t("failed") : t("offline") });
        return false;
      } finally {
        setSaving(false);
      }
    },
    [show, t]
  );

  return { save, saving };
}
