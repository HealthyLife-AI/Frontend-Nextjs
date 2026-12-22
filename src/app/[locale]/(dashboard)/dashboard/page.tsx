"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AlertTriangle, ArrowLeft, Bell, CalendarClock, CheckCircle2, ClipboardCheck, Plus } from "lucide-react";
import { useRemembered } from "@/components/ui/useRemembered";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/components/auth/AuthProvider";
import { AdherenceBadge } from "@/components/clients/AdherenceBadge";
import { Badge } from "@/components/ui/Badge";
import { AddPatientDialog } from "@/components/clients/AddPatientDialog";
import { DashboardStatTiles } from "@/components/clients/DashboardStatTiles";
import { FirstRunChecklist } from "@/components/clients/FirstRunChecklist";
import { getDashboardOverview, listClients } from "@/lib/clients/api";
import { useUnreadAlerts } from "@/components/alerts/UnreadAlertsProvider";
import { listAlerts } from "@/lib/alerts/api";
import { homeSummary } from "@/lib/alerts/homeSummary";
import { checklistState } from "@/lib/firstRun/checklist";
import { wasCredentialsShared } from "@/lib/firstRun/shared";
import { listMealPlans } from "@/lib/mealPlans/api";
import type { Client, DashboardOverview } from "@/lib/clients/types";
import type { Alert } from "@/lib/alerts/types";
import { localizedAlertMessage } from "@/lib/alerts/message";

const RECENT_ALERTS_SHOWN = 5;
const NEEDS_ATTENTION_SHOWN = 6;

/**
 * Phase 1, C3: patients with an open important alert lead the list; within each
 * group the server's own order (stopped logging, then declining) is kept.
 */
function sortImportantFirst(clients: Client[] | null, important: Set<number>): Client[] | null {
  if (clients === null) return null;
  return [...clients].sort((a, b) => Number(important.has(b.id)) - Number(important.has(a.id)));
}

/**
 * Home answers a different question than Patients: not "show me
 * everyone" but "who needs me today" — unread alerts and clients whose
 * adherence is moving the wrong way, ahead of the full roster. Product
 * review flagged that a bare `/dashboard` -> `/dashboard/patients`
 * redirect made "Home" and "Patients" read as one destination with two
 * nav items; this replaces the redirect rather than adding a second one.
 *
 * Deliberately NOT the roster table again — every row here already
 * exists on Patients (filterable, paginated, searchable); repeating it
 * here would give this screen no reason to exist. The stat tiles ARE
 * shared with Patients on purpose (`DashboardStatTiles`) — same headline
 * counts, asked from a different angle.
 */
export default function DashboardHomePage() {
  const t = useTranslations("dashboardHome");
  const tAlertType = useTranslations("alerts.type");
  const tAlerts = useTranslations("alerts");
  const tAlertMessage = useTranslations("alerts.message");
  const tGoals = useTranslations("goals");
  const tGoalType = useTranslations("healthRecords.goal");
  const goalText = (c: Client) => (c.goal_type ? tGoalType(c.goal_type) : tGoals(c.goal));
  const { authorizedFetch, user } = useAuth();
  const { count: unreadAlerts } = useUnreadAlerts();

  const [overview, setOverview] = useRemembered<DashboardOverview | null>("overview", null);
  const [needsAttention, setNeedsAttention] = useRemembered<Client[] | null>("home:attention", null);
  const [alerts, setAlerts] = useRemembered<Alert[] | null>("home:alerts", null);
  // Phase 1, C3: patients with an open important alert, so they lead the list below.
  const [importantIds, setImportantIds] = useRemembered<Set<number>>("home:important", new Set());
  const [adding, setAdding] = useState(false);
  // First-run: the first patients (only fetched while nobody has signed in) and whether any has a plan.
  const [firstPatients, setFirstPatients] = useState<Client[]>([]);
  const [firstPatientHasPlan, setFirstPatientHasPlan] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getDashboardOverview(authorizedFetch).then((result) => {
      if (!cancelled && result.ok) setOverview(result.data);
    });

    // Two calls, not one: ListClientsRequest's adherence filter takes a
    // single value, and "needs attention" spans two (declining and
    // stopped_logging) — merged here rather than asking the backend for
    // a filter shape only this screen would ever use.
    Promise.all([
      listClients(authorizedFetch, { adherence: "stopped_logging" }),
      listClients(authorizedFetch, { adherence: "declining" }),
    ]).then(([stopped, declining]) => {
      if (cancelled) return;
      const combined = [
        ...(stopped.ok ? stopped.data.data : []),
        ...(declining.ok ? declining.data.data : []),
      ];
      setNeedsAttention(combined);
    });

    listAlerts(authorizedFetch, { is_read: false }).then((result) => {
      if (!cancelled && result.ok) setAlerts(result.data.data.slice(0, RECENT_ALERTS_SHOWN));
    });

    listAlerts(authorizedFetch, { severity: "important" }).then((result) => {
      if (!cancelled && result.ok) {
        setImportantIds(new Set(result.data.data.filter((a) => !a.is_resolved).map((a) => a.subscriber_id)));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [authorizedFetch, setAlerts, setImportantIds, setNeedsAttention, setOverview]);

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
    <div className="flex flex-col gap-6">
      {/*
        Welcome banner in the landing page's hero language: deep-teal
        gradient, soft mint glow, the headline counts in plain words, and
        the two actions this screen leads to. Numbers are the server's totals
        (the bell's count and the overview), never the length of the short
        lists below.
      */}
      <section className="relative overflow-hidden rounded-panel bg-gradient-to-br from-mkt-teal-deep via-mkt-teal-cta to-mkt-dark-bg p-5 text-white shadow-brand sm:p-8">
        <div className="pointer-events-none absolute -top-24 end-[-4rem] h-72 w-72 rounded-full bg-mkt-mint/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 start-1/3 h-64 w-64 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-2xl flex-col gap-3">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-mkt-mint" aria-hidden="true" />
              {t("heroEyebrow")}
            </span>
            {/* AppShell only renders this page once status === "authenticated", so user is never null here. */}
            <h1 className="text-2xl font-extrabold leading-tight sm:text-[32px]">{t(isNew ? "greetingNew" : "greeting", { name: user!.name })}</h1>
            <p className="text-sm leading-relaxed text-white/80 sm:text-base">
              {isNew
                ? t("heroNew")
                : summary.allClear
                  ? t("heroAllClear")
                  : t("heroSummary", {
                      attentionCount: summary.attention ?? 100,
                      alertsCount: summary.alerts ?? 100,
                      attention: summary.attention ?? "…",
                      alerts: summary.alerts ?? "…",
                    })}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex h-11 items-center gap-2 rounded-field bg-white px-5 text-sm font-bold text-mkt-teal-deep shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <Plus size={18} strokeWidth={2.2} />
              {t(isNew ? "actionAddFirst" : "actionAddPatient")}
            </button>
            {!isNew && (
            <Link
              href="/dashboard/alerts"
              className="inline-flex h-11 items-center gap-2 rounded-field border border-white/30 bg-white/10 px-5 text-sm font-bold backdrop-blur transition-colors hover:bg-white/20"
            >
              {t("actionAlerts")}
              <ArrowLeft size={17} strokeWidth={2.2} className="ltr:rotate-180" />
            </Link>
            )}
          </div>
        </div>
      </section>

      {checklist?.visible && <FirstRunChecklist state={checklist} firstPatientId={firstPatients[0]?.id ?? null} onAddPatient={() => setAdding(true)} />}

      {!isNew && <DashboardStatTiles overview={overview} />}

      {!isNew && (
        <div className="-mt-3.5 grid grid-cols-2 gap-2.5 max-[359px]:grid-cols-1 sm:mt-0 sm:gap-4">
          <Link href="/dashboard/appointments" className="flex items-center gap-3 rounded-panel border border-border/70 bg-card p-3 shadow-panel transition-colors hover:border-primary/40 sm:gap-4 sm:p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] sm:h-11 sm:w-11 bg-mkt-mint-bg text-mkt-teal-deep"><CalendarClock size={20} strokeWidth={1.9} /></span>
            <span className="flex flex-col">
              {overview ? <span className="text-2xl font-extrabold text-ink">{overview.appointments_today}</span> : <span className="my-1 h-6 w-8 animate-pulse rounded-chip bg-ink-muted/10" aria-hidden="true" />}
              <span className="text-[13px] leading-snug text-ink-muted sm:text-sm">{t("appointmentsToday")}</span>
            </span>
          </Link>
          <Link href="/dashboard/alerts#proposals" className="flex items-center gap-3 rounded-panel border border-border/70 bg-card p-3 shadow-panel transition-colors hover:border-primary/40 sm:gap-4 sm:p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] sm:h-11 sm:w-11 bg-status-attention-bg text-status-attention"><ClipboardCheck size={20} strokeWidth={1.9} /></span>
            <span className="flex flex-col">
              {overview ? <span className="text-2xl font-extrabold text-ink">{overview.pending_proposals}</span> : <span className="my-1 h-6 w-8 animate-pulse rounded-chip bg-ink-muted/10" aria-hidden="true" />}
              <span className="text-[13px] leading-snug text-ink-muted sm:text-sm">{t("pendingProposals")}</span>
            </span>
          </Link>
        </div>
      )}

      {!isNew && (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-2 rounded-panel border border-border/70 bg-card p-4 shadow-panel sm:p-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-2.5 text-base font-bold text-ink">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-status-attention-bg text-status-attention"><AlertTriangle size={18} strokeWidth={1.9} /></span>
              {t("needsAttentionTitle")}
            </h2>
            <Link href="/dashboard/patients" className="tap rounded-full bg-canvas px-3 py-1 text-xs font-bold text-mkt-teal-deep transition-colors hover:bg-mkt-mint-bg">
              {t("viewAll")}
            </Link>
          </div>

          {needsAttention === null && <Skeleton rows={4} />}

          {needsAttention?.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <CheckCircle2 size={28} strokeWidth={1.75} className="text-status-on-track" />
              <p className="text-sm text-ink-muted">{t("needsAttentionEmpty")}</p>
            </div>
          )}

          {sortImportantFirst(needsAttention, importantIds)?.slice(0, NEEDS_ATTENTION_SHOWN).map((client) => (
            <Link
              key={client.id}
              href={`/dashboard/patients/${client.id}`}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-field p-3 transition-colors hover:bg-mkt-mint-bg/60"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-mkt-mint-bg to-mkt-sky/40 text-sm font-bold text-mkt-teal-deep ring-1 ring-mkt-mint-border/60">
                  {client.name.charAt(0)}
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-bold text-ink">{client.name}</span>
                  <span className="truncate text-xs text-ink-muted">{goalText(client)}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 ms-auto">
                {importantIds.has(client.id) && <Badge tone="danger">{tAlerts("severityImportant")}</Badge>}
                <AdherenceBadge status={client.adherence_status} clientStatus={client.status} />
              </div>
            </Link>
          ))}
        </section>

        <section className="flex flex-col gap-2 rounded-panel border border-border/70 bg-card p-4 shadow-panel sm:p-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-2.5 text-base font-bold text-ink">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-mkt-mint-bg text-mkt-teal-deep"><Bell size={18} strokeWidth={1.9} /></span>
              {t("alertsTitle")}
            </h2>
            <Link href="/dashboard/alerts" className="tap rounded-full bg-canvas px-3 py-1 text-xs font-bold text-mkt-teal-deep transition-colors hover:bg-mkt-mint-bg">
              {t("viewAll")}
            </Link>
          </div>

          {alerts === null && <Skeleton rows={4} />}

          {alerts?.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <CheckCircle2 size={28} strokeWidth={1.75} className="text-status-on-track" />
              <p className="text-sm text-ink-muted">{t("alertsEmpty")}</p>
            </div>
          )}

          {alerts?.map((alert) => (
            <Link
              key={alert.id}
              href={`/dashboard/patients/${alert.subscriber_id}`}
              className="flex flex-col gap-1 rounded-field border-s-[3px] border-s-status-attention/60 bg-canvas/60 p-3 transition-colors hover:bg-mkt-mint-bg/60"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
                  {alert.subscriber_name}
                  {alert.severity === "important" && <Badge tone="danger">{tAlerts("severityImportant")}</Badge>}
                </span>
                <span className="shrink-0 rounded-full bg-card px-2 py-0.5 text-[11px] font-bold text-ink-muted">{tAlertType(alert.type)}</span>
              </div>
              <span className="line-clamp-2 text-xs text-ink-muted sm:block sm:truncate">{localizedAlertMessage(alert, tAlertMessage)}</span>
            </Link>
          ))}
        </section>
      </div>
      )}

      <AddPatientDialog
        key={adding ? "open" : "closed"}
        open={adding}
        onClose={() => setAdding(false)}
        onCreated={() => {
          getDashboardOverview(authorizedFetch).then((r) => r.ok && setOverview(r.data));
        }}
      />
    </div>
  );
}
