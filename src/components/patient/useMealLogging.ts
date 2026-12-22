"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { deleteMealLog, getLogsForDay, getPlan, logMealItem } from "@/lib/patient/api";
import { patientCache } from "@/lib/patient/cache";
import { foodLogPayload, type FoodLogPayload } from "@/lib/patient/logFood";
import { chosenItems, mealLogPayloads, type MealLogPayload, type Picks } from "@/lib/patient/logMeal";
import type { MealName } from "@/lib/mealPlans/types";
import type { PatientFood, PatientMeal, PatientMealLog } from "@/lib/patient/types";
import { usePatientAuth } from "./PatientAuthProvider";
import { usePatientToast } from "./PatientToast";
import { usePatientQuery } from "./usePatientQuery";
import { useToday } from "./useToday";

type Payload = MealLogPayload | FoodLogPayload;

export function usePlan() {
  return usePatientQuery("plan", getPlan);
}

export function useTodayLogs() {
  const day = useToday();
  return usePatientQuery(`logs:${day}`, (fetcher) => getLogsForDay(fetcher, day));
}

/** Logs a plan meal or another food in one go and offers to undo it. The screen updates before the next request. */
export function useMealLogging() {
  const t = useTranslations("patient.logging");
  const tMeals = useTranslations("patient.meals");
  const { patientFetch } = usePatientAuth();
  const show = usePatientToast();
  const day = useToday();
  const [busy, setBusy] = useState<number | null>(null);
  const pending = useRef(new Map<string, Payload[]>());
  const key = `logs:${day}`;

  /** Removes logs of today and says so. */
  const remove = useCallback(
    async (logs: PatientMealLog[]) => {
      const results = await Promise.all(logs.map((log) => deleteMealLog(patientFetch, log.id).catch(() => false)));
      const removed = new Set(logs.filter((_, i) => results[i]).map((log) => log.id));
      patientCache.set<PatientMealLog[]>(key, (current) => current.filter((log) => !removed.has(log.id)));
      show(results.every(Boolean) ? { tone: "ok", text: t("undone") } : { tone: "error", text: t("undoFailed") });
    },
    [key, patientFetch, show, t]
  );

  /**
   * Sends one or more entries. `attempt` names this exact choice: its keys are
   * kept until it is saved, so a retry never doubles an entry that already
   * reached the server.
   */
  const send = useCallback(
    async (attempt: string, build: () => Payload[], name: string): Promise<boolean> => {
      const payloads = pending.current.get(attempt) ?? build();
      pending.current.set(attempt, payloads);
      try {
        const results = await Promise.all(payloads.map((payload) => logMealItem(patientFetch, payload)));
        if (results.every((r) => r.ok)) {
          pending.current.delete(attempt);
          const logs = results.flatMap((r) => (r.ok ? [r.data] : []));
          patientCache.set<PatientMealLog[]>(key, (current) => [...logs, ...current.filter((c) => !logs.some((l) => l.id === c.id))]);
          show({ tone: "ok", text: t("logged", { meal: name }), action: { label: t("undo"), run: () => remove(logs) } });
          return true;
        }
        show({ tone: "error", text: t("failed") });
      } catch {
        show({ tone: "error", text: navigator.onLine ? t("failed") : t("offline") });
      }

      return false;
    },
    [key, patientFetch, remove, show, t]
  );

  const log = useCallback(
    async (meal: PatientMeal, picks: Picks = {}): Promise<boolean> => {
      setBusy(meal.id);
      const saved = await send(`${day}:${meal.id}:${JSON.stringify(picks)}`, () => mealLogPayloads(chosenItems(meal, picks), () => crypto.randomUUID()), tMeals(meal.name));
      setBusy(null);

      return saved;
    },
    [day, send, tMeals]
  );

  const logFood = useCallback(
    (food: PatientFood, amount: number, meal: MealName, name: string): Promise<boolean> =>
      send(`${day}:food:${food.id}:${amount}:${meal}`, () => [foodLogPayload(food, amount, meal, crypto.randomUUID())], name),
    [day, send]
  );

  return { log, logFood, remove, busy };
}
