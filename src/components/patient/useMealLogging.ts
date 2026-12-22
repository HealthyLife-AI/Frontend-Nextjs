"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { deleteMealLog, getLogsForDay, getPlan, logMealItem } from "@/lib/patient/api";
import { patientCache } from "@/lib/patient/cache";
import { chosenItems, mealLogPayloads, type MealLogPayload, type Picks } from "@/lib/patient/logMeal";
import type { PatientMeal, PatientMealLog } from "@/lib/patient/types";
import { usePatientAuth } from "./PatientAuthProvider";
import { usePatientToast } from "./PatientToast";
import { usePatientQuery } from "./usePatientQuery";
import { useToday } from "./useToday";

export function usePlan() {
  return usePatientQuery("plan", getPlan);
}

export function useTodayLogs() {
  const day = useToday();
  return usePatientQuery(`logs:${day}`, (fetcher) => getLogsForDay(fetcher, day));
}

/** Logs a plan meal in one go and offers to undo it. The screen updates before the next request. */
export function useMealLogging() {
  const t = useTranslations("patient.logging");
  const tMeals = useTranslations("patient.meals");
  const { patientFetch } = usePatientAuth();
  const show = usePatientToast();
  const day = useToday();
  const [busy, setBusy] = useState<number | null>(null);
  const pending = useRef(new Map<string, MealLogPayload[]>());
  const key = `logs:${day}`;

  const undo = useCallback(
    async (logs: PatientMealLog[]) => {
      const results = await Promise.all(logs.map((log) => deleteMealLog(patientFetch, log.id).catch(() => false)));
      const removed = new Set(logs.filter((_, i) => results[i]).map((log) => log.id));
      patientCache.set<PatientMealLog[]>(key, (current) => (current ?? []).filter((log) => !removed.has(log.id)));
      show(results.every(Boolean) ? { tone: "ok", text: t("undone") } : { tone: "error", text: t("undoFailed") });
    },
    [key, patientFetch, show, t]
  );

  const log = useCallback(
    async (meal: PatientMeal, picks: Picks = {}): Promise<boolean> => {
      setBusy(meal.id);
      // The same keys on a retry of the same choice, so entries that already reached the server are not doubled.
      const attempt = `${day}:${meal.id}:${JSON.stringify(picks)}`;
      const payloads = pending.current.get(attempt) ?? mealLogPayloads(chosenItems(meal, picks), () => crypto.randomUUID());
      pending.current.set(attempt, payloads);
      let saved = false;
      try {
        const results = await Promise.all(payloads.map((payload) => logMealItem(patientFetch, payload)));
        saved = results.every((r) => r.ok);
        if (saved) {
          pending.current.delete(attempt);
          const logs = results.flatMap((r) => (r.ok ? [r.data] : []));
          patientCache.set<PatientMealLog[]>(key, (current) => [...logs, ...(current ?? []).filter((c) => !logs.some((l) => l.id === c.id))]);
          show({ tone: "ok", text: t("logged", { meal: tMeals(meal.name) }), action: { label: t("undo"), run: () => undo(logs) } });
        } else show({ tone: "error", text: t("failed") });
      } catch {
        show({ tone: "error", text: navigator.onLine ? t("failed") : t("offline") });
      }
      setBusy(null);

      return saved;
    },
    [day, key, patientFetch, show, t, tMeals, undo]
  );

  return { log, busy };
}
