import { useTranslations } from "next-intl";
import { FileText, UtensilsCrossed } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { AdherenceBadge } from "@/components/clients/AdherenceBadge";
import { BmiSummary } from "@/components/clients/BmiSummary";
import { ClientActivity } from "@/components/clients/ClientActivity";
import { ConsentStatus } from "@/components/clients/ConsentStatus";
import type { Client, HealthProfile } from "@/lib/clients/types";
import type { ProgressResponse } from "@/lib/progress/types";

/**
 * Patient header in the landing page's hero language: a deep-teal banner
 * carrying identity + the two next actions, over a white facts strip.
 * `progress` and `profile` arrive after the patient; their facts hold a place
 * until then.
 */
export function PatientHeader({
  client,
  progress,
  progressFailed,
  profile,
}: {
  client: Client;
  progress: ProgressResponse | null;
  progressFailed: boolean;
  /** Height and age only, for the BMI line's fallback and its band (Item B). */
  profile: HealthProfile | null;
}) {
  const t = useTranslations("clients.detail");
  const tGoals = useTranslations("goals");
  const tGoalType = useTranslations("healthRecords.goal");
  const tCommon = useTranslations("common");
  const tBmi = useTranslations("clients.bmi");

  return (
    <section className="overflow-hidden rounded-panel border border-border/70 bg-card shadow-panel">
      <div className="relative overflow-hidden bg-gradient-to-br from-mkt-teal-deep via-mkt-teal-cta to-mkt-dark-bg p-5 text-white sm:p-7">
        <div className="pointer-events-none absolute -top-24 end-[-3rem] h-64 w-64 rounded-full bg-mkt-mint/25 blur-3xl" aria-hidden="true" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/15 text-2xl font-extrabold ring-4 ring-white/15 backdrop-blur">
              {client.name.charAt(0)}
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-extrabold leading-tight">{client.name}</h1>
              <span className="w-fit rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold tracking-wide" dir="ltr">
                {client.code}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
            <Link
              href={`/dashboard/patients/${client.id}/plan`}
              className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-field bg-white px-2 text-[13px] sm:gap-2 sm:px-5 sm:text-sm font-bold text-mkt-teal-deep shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <UtensilsCrossed size={18} strokeWidth={2} />
              {t("planLink")}
            </Link>
            <Link
              href={`/dashboard/patients/${client.id}/health-profile`}
              className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-field border border-white/30 bg-white/10 px-2 text-[13px] sm:gap-2 sm:px-5 sm:text-sm font-bold backdrop-blur transition-colors hover:bg-white/20"
            >
              <FileText size={18} strokeWidth={2} />
              {t("healthProfileLink")}
            </Link>
          </div>
        </div>
      </div>

      {/* Six facts: 2 / 3 / 6 columns (the old 5-column grid left "adherence" alone on a
          second row). On one row the columns size to their content, so a long status pill
          ("hasn't signed in yet") doesn't wrap inside a fixed sixth. Hairlines come from a
          1px gap over the divider color, so they stay right at every column count. */}
      <dl className="grid grid-cols-2 gap-px bg-divider text-sm sm:grid-cols-3 lg:grid-cols-[repeat(6,auto)] [&>div]:bg-card">
        <div className="flex min-w-0 flex-col gap-1.5 p-4 sm:p-5">
          <dt className="text-xs font-semibold text-ink-muted">{t("phoneLabel")}</dt>
          <dd className="font-bold text-ink">
            <bdi dir="ltr">{client.phone ?? "—"}</bdi>
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 p-4 sm:p-5">
          <dt className="text-xs font-semibold text-ink-muted">{t("usernameLabel")}</dt>
          <dd>
            {client.username ? (
              <span className="font-bold text-ink" dir="ltr">
                {client.username}
              </span>
            ) : (
              <span className="inline-flex w-fit rounded-full bg-status-attention-bg px-2.5 py-0.5 text-xs font-bold text-status-attention">{t("noUsername")}</span>
            )}
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 p-4 sm:p-5">
          <dt className="text-xs font-semibold text-ink-muted">{t("goalLabel")}</dt>
          <dd className="font-bold text-ink">{client.goal_type ? tGoalType(client.goal_type) : tGoals(client.goal)}</dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 p-4 sm:p-5">
          <dt className="text-xs font-semibold text-ink-muted">{t(client.activity ? "lastActiveLabel" : "statusLabel")}</dt>
          <dd>
            <ClientActivity client={client} align="items-start" />
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 p-4 sm:p-5">
          <dt className="text-xs font-semibold text-ink-muted">{tBmi("label")}</dt>
          <dd>
            <BmiSummary
              enteredBmi={progress?.body_composition.latest?.bmi}
              recordedAt={progress?.body_composition.latest?.recorded_at ?? null}
              weightKg={progress?.body_composition.latest?.weight_kg ?? profile?.weight_kg ?? null}
              heightCm={profile?.height_cm ?? null}
              age={profile?.age ?? null}
            />
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 p-4 sm:p-5">
          <dt className="text-xs font-semibold text-ink-muted">{t("adherenceLabel")}</dt>
          {/*
            The same live classification as the adherence box below
            (progress.adherence.status), not the stored column: that one is
            only refreshed when the patient logs and by the 06:00 job, so it
            can disagree with the box for the rest of the day. The stored
            value is the fallback only if the progress call failed; a
            placeholder holds the place while it loads so a stale value is
            never shown first.
          */}
          <dd>
            {progress ? (
              <AdherenceBadge status={progress.adherence.status} />
            ) : progressFailed ? (
              <AdherenceBadge status={client.adherence_status} clientStatus={client.status} />
            ) : (
              <span className="inline-block h-6 w-24 animate-pulse rounded-full bg-ink-muted/10" role="status" aria-label={tCommon("loading")} />
            )}
          </dd>
        </div>
      </dl>

      {client.consent && <ConsentStatus consent={client.consent} />}
    </section>
  );
}
