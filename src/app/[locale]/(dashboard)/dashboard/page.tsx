"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { useUnreadAlerts } from "@/components/alerts/UnreadAlertsProvider";
import { BookAppointmentDialog } from "@/components/appointments/BookAppointmentDialog";
import { useAuth } from "@/components/auth/AuthProvider";
import { AddPatientDialog } from "@/components/clients/AddPatientDialog";
import { FirstRunChecklist } from "@/components/clients/FirstRunChecklist";
import { AlertsCard } from "@/components/dashboard/AlertsCard";
import { AttentionCard } from "@/components/dashboard/AttentionCard";
import { DayCard } from "@/components/dashboard/DayCard";
import { RosterCard } from "@/components/dashboard/RosterCard";
import { WaitingCard } from "@/components/dashboard/WaitingCard";
import { useOpenRequests } from "@/components/quickRequests/OpenRequestsProvider";
import { Button } from "@/components/ui/Button";
import { useMinute } from "@/components/ui/useMinute";
import { useRefreshWhileVisible } from "@/components/ui/useRefreshWhileVisible";
import { useRemembered } from "@/components/ui/useRemembered";
import { listAlerts } from "@/lib/alerts/api";
import { homeSummary } from "@/lib/alerts/homeSummary";
import type { Alert } from "@/lib/alerts/types";
import type { ApiResult } from "@/lib/api";
import { listAppointments, type Appointment } from "@/lib/appointments/api";
import { getDashboardOverview, listClients } from "@/lib/clients/api";
import type { Client, DashboardOverview } from "@/lib/clients/types";
import { checklistState } from "@/lib/firstRun/checklist";
import { wasCredentialsShared } from "@/lib/firstRun/shared";
import { partOfDay } from "@/lib/home/day";
import { listMealPlans } from "@/lib/mealPlans/api";

const RECENT_ALERTS_SHOWN = 5;
const REFRESH_MS = 5 * 60_000;
const DAY_MS = 86_400_000;

/** From yesterday, so that today is in it whatever the clinic's time zone, to the two weeks the appointments page shows. */
const appointmentDates = () => [-1, 14].map((days) => new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10)) as [string, string];

/**
 * Home answers a different question than Patients: not "show me everyone" but
 * "how is my day, and who needs me". Top to bottom: a greeting on the page
 * itself (no banner), the day and what waits for an answer, the roster as one
 * bar, then who is slipping and what just happened. Every number is the
 * server's total, never the length of the short lists.
 *
 * A new account sees the greeting and its first three steps only.
 */
export default function DashboardHomePage() {
  const t = useTranslations("dashboardHome");
  const { authorizedFetch, user } = useAuth();
  const { count: unreadAlerts } = useUnreadAlerts();
  const { count: openRequests } = useOpenRequests();
  const now = useMinute();

  const [overview, setOverview] = useRemembered<DashboardOverview | null>("overview", null);
  const [appointments, setAppointments] = useRemembered<Appointment[] | null>("home:appointments", null);
  const [needsAttention, setNeedsAttention] = useRemembered<Client[] | null>("home:attention", null);
  const [alerts, setAlerts] = useRemembered<Alert[] | null>("home:alerts", null);
  const [importantIds, setImportantIds] = useRemembered<Set<number>>("home:important", new Set());
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [booking, setBooking] = useState(false);
  // First-run: the first patients (only fetched while nobody has signed in) and whether any has a plan.
  const [firstPatients, setFirstPatients] = useState<Client[]>([]);
  const [firstPatientHasPlan, setFirstPatientHasPlan] = useState(false);

  // An answer that arrives after leaving the page (or signing out) is dropped.
  const onPage = useRef(false);
  useEffect(() => {
    onPage.current = true;
    return () => {
      onPage.current = false;
    };
  }, []);

  const load = useCallback(() => {
    // Each card fills as its own answer arrives; the page only waits for all of them to know whether one failed.
    const show = <T,>(request: Promise<ApiResult<T>>, keep: (data: T) => void) =>
      request.then((result) => {
        if (result.ok && onPage.current) keep(result.data);
        return result.ok;
      });

    // The list's adherence filter takes one value and "needs attention" spans two.
    const slipping = Promise.all([listClients(authorizedFetch, { adherence: "stopped_logging" }), listClients(authorizedFetch, { adherence: "declining" })]).then(
      ([stopped, declining]): ApiResult<Client[]> => (!stopped.ok ? stopped : !declining.ok ? declining : { ...stopped, data: [...stopped.data.data, ...declining.data.data] })
    );

    Promise.all([
      show(getDashboardOverview(authorizedFetch), setOverview),
      show(listAppointments(authorizedFetch, ...appointmentDates()), setAppointments),
      show(slipping, setNeedsAttention),
      show(listAlerts(authorizedFetch, { is_read: false }), (list) => setAlerts(list.data.slice(0, RECENT_ALERTS_SHOWN))),
      show(listAlerts(authorizedFetch, { severity: "important" }), (list) => setImportantIds(new Set(list.data.filter((a) => !a.is_resolved).map((a) => a.subscriber_id)))),
    ]).then((answers) => onPage.current && setFailed(answers.includes(false)));
  }, [authorizedFetch, setAlerts, setAppointments, setImportantIds, setNeedsAttention, setOverview]);

  useRefreshWhileVisible(load, REFRESH_MS);

  const loadFirstRun = useCallback(async () => {
    const list = await listClients(authorizedFetch, {});
    if (!list.ok) return;
    const patients = list.data.data.slice(0, 3);
    setFirstPatients(patients);
    const plans = await Promise.all(patients.map((patient) => listMealPlans(authorizedFetch, patient.id)));
    setFirstPatientHasPlan(plans.some((result) => result.ok && result.data.some((plan) => !plan.is_template)));
  }, [authorizedFetch]);

  // Only a nutritionist whose patients have not signed in yet can still be in their first run.
  const firstRunPossible = overview !== null && overview.active === 0;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads on mount, after the overview says first-run applies
    if (firstRunPossible && overview.total > 0) loadFirstRun();
  }, [firstRunPossible, overview?.total, loadFirstRun]);

  const summary = homeSummary({ unreadAlerts, overview });
  const isNew = overview !== null && overview.total === 0 && overview.archived === 0;
  const checklist = overview
    ? checklistState({
        patientCount: overview.total,
        firstPatientHasPlan,
        anyPatientSignedIn: overview.active > 0,
        credentialsSharedHere: overview.total > 0 && wasCredentialsShared(),
      })
    : null;

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 gap-y-2">
        {/* AppShell only renders this page once status === "authenticated", so user is never null here. */}
        <h1 className="flex flex-col text-ink">
          <span className="text-sm font-semibold text-mkt-teal-deep sm:text-base">{t(isNew ? "hello.new" : `hello.${partOfDay(now.getHours())}`)}</span>
          <span className="break-words text-[26px] font-extrabold leading-tight sm:text-[34px]">{user!.name}</span>
        </h1>
        {!isNew && (
          <Button onClick={() => setAdding(true)} aria-label={t("addPatient")} className="max-sm:px-4">
            <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
            {/* On a phone the name beside it needs the width. */}
            <span className="sm:hidden">{t("addShort")}</span>
            <span className="max-sm:hidden">{t("addPatient")}</span>
          </Button>
        )}
        <p className="col-span-2 max-w-2xl text-sm leading-relaxed text-ink-soft sm:text-[15px]">
          {isNew ? (
            t("introNew")
          ) : summary.allClear ? (
            t("allClear")
          ) : summary.attention === null || summary.alerts === null ? (
            <span className="inline-block h-4 w-64 max-w-full animate-pulse rounded-chip bg-ink-muted/10" aria-hidden="true" />
          ) : (
            t("summary", { attentionCount: summary.attention, attention: String(summary.attention), alertsCount: summary.alerts, alerts: String(summary.alerts) })
          )}
        </p>
      </header>

      {failed && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-field bg-status-late-bg px-4 py-2.5 text-sm text-status-late-ink">
          {t("loadFailed")}
          <button type="button" onClick={load} className="tap font-bold underline">
            {t("retry")}
          </button>
        </p>
      )}

      {checklist?.visible && <FirstRunChecklist state={checklist} firstPatientId={firstPatients[0]?.id ?? null} onAddPatient={() => setAdding(true)} />}

      {!isNew && (
        <>
          <div className="grid gap-2.5 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-6">
            <DayCard appointments={appointments} onBook={() => setBooking(true)} />
            <WaitingCard requests={openRequests} proposals={overview?.pending_proposals ?? null} alerts={unreadAlerts} />
          </div>
          <RosterCard overview={overview} />
          <div className="grid gap-5 sm:gap-6 lg:grid-cols-2">
            <AttentionCard clients={needsAttention} total={summary.attention} importantIds={importantIds} />
            <AlertsCard alerts={alerts} />
          </div>
        </>
      )}

      <AddPatientDialog key={adding ? "open" : "closed"} open={adding} onClose={() => setAdding(false)} onCreated={load} />
      <BookAppointmentDialog
        key={booking ? "booking" : "not-booking"}
        open={booking}
        subscriber={null}
        onClose={() => setBooking(false)}
        onDone={() => {
          setBooking(false);
          load();
        }}
      />
    </div>
  );
}
