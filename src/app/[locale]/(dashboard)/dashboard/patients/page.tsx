"use client";

import { NextStepEmpty } from "@/components/ui/NextStepEmpty";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { ChevronRight, Plus, Search, Users } from "lucide-react";
import { useRemembered } from "@/components/ui/useRemembered";
import { Skeleton } from "@/components/ui/Skeleton";
import { remembered } from "@/lib/remembered";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { AddPatientDialog } from "@/components/clients/AddPatientDialog";
import { ClientActivity } from "@/components/clients/ClientActivity";
import { AdherenceBadge } from "@/components/clients/AdherenceBadge";
import { FollowUpEndedBadge } from "@/components/clients/FollowUpControls";
import { DashboardStatTiles } from "@/components/clients/DashboardStatTiles";
import { getDashboardOverview, listClients } from "@/lib/clients/api";
import type { Client, ClientListResponse, DashboardOverview } from "@/lib/clients/types";
import { PageHeader } from "@/components/ui/PageHeader";

/**
 * The adherence values must match `ListClientsRequest`'s allow-list
 * exactly (BR-14: stable/declining/stopped_logging). They previously sent
 * the pre-S4-03 vocabulary, which that request rejects with a 422 — the
 * list then rendered its loading state forever, since a failed fetch
 * leaves `clients` null.
 */
const STATUS_FILTERS = [
  { labelKey: "filterAll", status: undefined, adherence: undefined, archived: false },
  { labelKey: "filterActive", status: "active", adherence: undefined, archived: false },
  { labelKey: "filterPending", status: "pending", adherence: undefined, archived: false },
  { labelKey: "filterStable", status: undefined, adherence: "stable", archived: false },
  { labelKey: "filterDeclining", status: undefined, adherence: "declining", archived: false },
  { labelKey: "filterStoppedLogging", status: undefined, adherence: "stopped_logging", archived: false },
  // Patients whose follow-up ended: a separate list, never mixed into the roster.
  { labelKey: "filterArchived", status: undefined, adherence: undefined, archived: true },
] as const;

/**
 * F-2 / S2-10: Client List / Dashboard — the approved Stitch reference
 * (design-reference/.../nutricare_3) combines the stat-tile row and the
 * client table into one screen, reached from the "Patients" nav item
 * (not "Dashboard" — the mockup's active nav state there is المرضى).
 *
 * Data fetching is client-side (see AuthProvider's docblock for why: SSR
 * would need to rotate the refresh cookie from a Server Component render,
 * which Next.js doesn't allow). Filters/search/page still live in the URL
 * — dashboard-builder's "state is the URL, not client state" principle,
 * just navigated via client-side routing instead of a raw `<form
 * method="get">`, since a full page reload would fight the CSR fetch.
 */
export default function PatientsPage() {
  const t = useTranslations("clients.list");
  const { authorizedFetch } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const status = searchParams.get("status") ?? undefined;
  const adherence = searchParams.get("adherence") ?? undefined;
  const search = searchParams.get("search") ?? "";
  const archived = searchParams.get("archived") === "1";
  const page = Number(searchParams.get("page") ?? "1");

  const listKey = `patients:${JSON.stringify([status, adherence, search, page, archived])}`;
  const [overview, setOverview] = useRemembered<DashboardOverview | null>("overview", null);
  const [clients, setClients] = useRemembered<Client[] | null>(listKey, null);
  const [meta, setMeta] = useRemembered<ClientListResponse["meta"] | null>(`${listKey}:meta`, null);
  const [loading, setLoading] = useState(() => !remembered.has(listKey));
  const [adding, setAdding] = useState(false);
  // Guards against a slower, superseded reload() overwriting a faster,
  // newer one's results (filter clicked twice in a row, or onCreated
  // firing while a filter-change reload is still in flight).
  const requestIdRef = useRef(0);

  const reload = useCallback(async () => {
    const id = ++requestIdRef.current;
    const [overviewResult, clientsResult] = await Promise.all([
      getDashboardOverview(authorizedFetch),
      listClients(authorizedFetch, { status, adherence, search, page, archived }),
    ]);
    if (requestIdRef.current !== id) return;

    if (overviewResult.ok) setOverview(overviewResult.data);
    if (clientsResult.ok) {
      setClients(clientsResult.data.data);
      setMeta(clientsResult.data.meta);
      // The patient page starts from the row that was clicked, then loads the rest.
      for (const client of clientsResult.data.data) {
        if (!remembered.has(`client:${client.id}`)) remembered.set(`client:${client.id}`, client);
      }
    }
  }, [authorizedFetch, status, adherence, search, page, archived, setOverview, setClients, setMeta]);

  useEffect(() => {
    let cancelled = false;

    // Necessary setState-in-effect: this IS the data fetch (dashboard
    // overview + client list for the current filters), there's no
    // render-time computation that could replace it. It has to
    // run as soon as the effect fires — not after the await — so the table
    // shows its loading state immediately when filters change, unless these
    // rows were already seen: then they stay up while they are refreshed.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(!remembered.has(listKey));

    reload().then(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [reload, listKey]);

  function navigate(next: { status?: string; adherence?: string; search?: string; page?: number; archived?: boolean }) {
    const query: Record<string, string> = {};
    if (next.archived) query.archived = "1";
    if (next.status) query.status = next.status;
    if (next.adherence) query.adherence = next.adherence;
    if (next.search) query.search = next.search;
    if (next.page && next.page > 1) query.page = String(next.page);

    router.push({ pathname: "/dashboard/patients", query });
  }

  function isFilterActive(filter: (typeof STATUS_FILTERS)[number]) {
    return filter.status === status && filter.adherence === adherence && filter.archived === archived;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader title={t("title")} subtitle={t("subtitle")} />

        <Button onClick={() => setAdding(true)}>
          <Plus size={18} strokeWidth={1.75} />
          {t("addButton")}
        </Button>
      </div>

      <AddPatientDialog
        key={adding ? "open" : "closed"}
        open={adding}
        onClose={() => setAdding(false)}
        onCreated={reload}
      />

      {/*
        PRD §5: "Overview stat cards: total clients, stable, declining,
        stopped logging" — the three direction counts are the row's point
        (BR-14), so all three are shown rather than only `declining`.
        `not_logged_today` is kept as a fifth because it is a different
        axis and the one a nutritionist acts on the same day: it is what
        the FR-22 reminder job sends on. `active` was dropped from the
        row — pending-vs-activated is onboarding, not adherence, and it
        is still a filter chip and a badge in the table below.
      */}
      <DashboardStatTiles overview={overview} />

      <div className="flex flex-col gap-3 rounded-panel border border-border/70 bg-card p-3 shadow-panel sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4">
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.labelKey}
              type="button"
              onClick={() => navigate({ status: filter.status, adherence: filter.adherence, archived: filter.archived })}
              className={`min-h-9 rounded-full px-3 text-[13px] font-semibold transition-all sm:min-h-0 sm:px-4 sm:py-2 sm:text-sm ${
                isFilterActive(filter)
                  ? "bg-gradient-to-br from-primary to-mkt-teal-deep text-white shadow-brand"
                  : "text-ink-muted hover:bg-mkt-mint-bg hover:text-mkt-teal-deep max-sm:bg-canvas"
              }`}
            >
              {t(filter.labelKey)}
              {filter.archived && !!overview?.archived && <span className="ms-1.5 tabular-nums opacity-80">({overview.archived})</span>}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const value = new FormData(e.currentTarget).get("search");
            navigate({ status, adherence, archived, search: typeof value === "string" ? value : "" });
          }}
          className="relative flex items-center max-sm:order-first"
        >
          <Search size={17} className="pointer-events-none absolute start-3.5 text-ink-muted" />
          <input
            key={search}
            type="search"
            name="search"
            defaultValue={search}
            placeholder={t("searchPlaceholder")}
            className="h-11 w-full min-w-[260px] rounded-full border border-border bg-canvas/70 ps-10 pe-4 text-sm text-ink placeholder:text-ink-muted outline-none transition-all hover:border-primary/30 focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
          />
        </form>
      </div>

      <div className="overflow-hidden rounded-panel border border-border/70 bg-card shadow-panel">
        {loading && (
          <div className="p-4">
            <Skeleton rows={6} />
          </div>
        )}

        {!loading && clients?.length === 0 && (
          <div className="px-4 py-16">
            {archived || search || status || adherence ? (
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Users size={22} strokeWidth={1.75} />
                </div>
                <p className="text-sm text-ink-muted">{archived ? t("emptyArchived") : t("noResults")}</p>
              </div>
            ) : (
              <NextStepEmpty
                icon={Users}
                title={t("firstRun.title")}
                body={t("firstRun.body")}
                action={{ label: t("firstRun.action"), href: "/dashboard/patients/new" }}
              />
            )}
          </div>
        )}

        {/* A phone shows a card per patient: five columns do not fit, and a table that scrolls sideways hides who is off track. */}
        {!loading && !!clients?.length && (
          <>
            <ul className="divide-y divide-divider md:hidden">
              {clients.map((client) => (
                <ClientCard key={client.id} client={client} />
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] text-start text-sm">
                <thead>
                  <tr className="border-b border-border/70 bg-mkt-mint-bg/60 text-xs font-bold text-mkt-teal-deep">
                    <th className="px-5 py-3.5 text-start">{t("columnName")}</th>
                    <th className="px-5 py-3.5 text-start">{t("columnGoal")}</th>
                    <th className="px-5 py-3.5 text-start">{t(clients[0].activity ? "columnLastActive" : "columnStatus")}</th>
                    <th className="px-5 py-3.5 text-start">{t("columnAdherence")}</th>
                    <th className="px-5 py-3.5 text-end">{t("columnActions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => (
                    <ClientRow key={client.id} client={client} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3">
            <span className="text-sm text-ink-muted">
              {t("showingRange", {
                from: (meta.current_page - 1) * meta.per_page + 1,
                to: (meta.current_page - 1) * meta.per_page + (clients?.length ?? 0),
                total: meta.total,
              })}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={meta.current_page <= 1}
                onClick={() => navigate({ status, adherence, archived, search, page: meta.current_page - 1 })}
                className="min-h-10 rounded-field px-3 text-sm font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent"
              >
                {t("previousPage")}
              </button>
              <button
                type="button"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => navigate({ status, adherence, archived, search, page: meta.current_page + 1 })}
                className="min-h-10 rounded-field px-3 text-sm font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent"
              >
                {t("nextPage")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** The row's facts on a phone. The whole card opens the patient, which is also where a pending proposal is reviewed. */
function ClientCard({ client }: { client: Client }) {
  const t = useTranslations("clients.list");
  const tGoals = useTranslations("goals");
  const tGoalType = useTranslations("healthRecords.goal");
  // The last time keeps one place on every card, so a scroll down reads it alone. "Not signed in yet" is a chip like the others.
  const inCorner = client.status === "active" && !!client.activity;

  return (
    <li>
      <Link href={`/dashboard/patients/${client.id}`} className="flex items-center gap-3 px-4 py-3.5 active:bg-mkt-mint-bg/60">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center self-start rounded-full bg-gradient-to-br from-mkt-mint-bg to-mkt-sky/40 text-sm font-bold text-mkt-teal-deep ring-1 ring-mkt-mint-border/60" aria-hidden="true">
          {client.name.charAt(0)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex items-start gap-3">
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="break-words font-bold leading-snug text-ink">{client.name}</span>
              <span className="text-xs text-ink-muted">
                <bdi>{client.code}</bdi> · {client.goal_type ? tGoalType(client.goal_type) : tGoals(client.goal)}
              </span>
            </span>
            {inCorner && (
              <span className="shrink-0">
                <ClientActivity client={client} />
              </span>
            )}
          </span>
          <span className="flex flex-wrap gap-1.5">
            <AdherenceBadge status={client.adherence_status} clientStatus={client.status} />
            {!inCorner && <ClientActivity client={client} />}
            {client.archived_at && <FollowUpEndedBadge />}
            {!!client.pending_proposals_count && (
              <span className="rounded-full bg-status-attention-bg px-2.5 py-0.5 text-xs font-bold text-status-attention-ink">{t("pendingProposals", { count: client.pending_proposals_count })}</span>
            )}
          </span>
        </span>
        <ChevronRight size={18} strokeWidth={1.75} className="shrink-0 text-ink-muted rtl:-scale-x-100" aria-hidden="true" />
      </Link>
    </li>
  );
}

function ClientRow({ client }: { client: Client }) {
  const t = useTranslations("clients.list");
  const tGoals = useTranslations("goals");
  const tGoalType = useTranslations("healthRecords.goal");
  const goalText = (c: Client) => (c.goal_type ? tGoalType(c.goal_type) : tGoals(c.goal));

  return (
    <tr className="border-b border-divider transition-colors last:border-0 hover:bg-mkt-mint-bg/40">
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-mkt-mint-bg to-mkt-sky/40 text-sm font-bold text-mkt-teal-deep ring-1 ring-mkt-mint-border/60">
            {client.name.charAt(0)}
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-bold text-ink">{client.name}</span>
            <span className="text-xs text-ink-muted">{client.code}</span>
          </div>
        </div>
      </td>
      <td className="px-5 py-3.5 text-ink-muted">{goalText(client)}</td>
      <td className="px-5 py-3.5">
        <div className="flex flex-wrap items-start gap-1.5">
          <ClientActivity client={client} />
          {client.archived_at && <FollowUpEndedBadge />}
          {!!client.pending_proposals_count && (
            <Link href={`/dashboard/patients/${client.id}`} className="rounded-full bg-status-attention-bg px-2.5 py-0.5 text-xs font-bold text-status-attention-ink">
              {t("pendingProposals", { count: client.pending_proposals_count })}
            </Link>
          )}
        </div>
      </td>
      <td className="px-5 py-3.5">
        <AdherenceBadge status={client.adherence_status} clientStatus={client.status} />
      </td>
      <td className="px-5 py-3.5 text-end">
        <Link
          href={`/dashboard/patients/${client.id}`}
          className="inline-flex items-center rounded-full border border-primary/25 bg-card px-3.5 py-1.5 text-xs font-bold text-mkt-teal-deep transition-colors hover:border-primary hover:bg-mkt-mint-bg"
        >
          {t("viewAction")}
        </Link>
      </td>
    </tr>
  );
}
