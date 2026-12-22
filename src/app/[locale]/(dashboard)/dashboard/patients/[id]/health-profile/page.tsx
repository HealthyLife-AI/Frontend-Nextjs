"use client";

import { use } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { HealthProfileForm } from "@/components/clients/HealthProfileForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { FollowUpGate } from "@/components/clients/FollowUpControls";
import { HealthRecordsEditor } from "@/components/healthRecords/HealthRecordsEditor";
import { ConditionsCard } from "@/components/healthRecords/ConditionsCard";
import { PageContainer } from "@/components/layout/PageContainer";

export default function HealthProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations("clients.healthProfile");
  const tDetail = useTranslations("clients.detail");

  return (
    <PageContainer variant="form">
      <Link
        href={`/dashboard/patients/${id}`}
        className="inline-flex min-h-10 w-fit items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 sm:min-h-0 text-sm font-semibold text-ink-muted shadow-panel transition-colors hover:border-primary/30 hover:text-mkt-teal-deep"
      >
        <ArrowRight size={16} className="rtl:-scale-x-100" />
        {tDetail("backToPatient")}
      </Link>

      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <div className="rounded-panel border border-border/70 bg-card p-6 shadow-panel">
        <FollowUpGate subscriberId={id}>
          <HealthProfileForm subscriberId={id} />
        </FollowUpGate>
      </div>

      <FollowUpGate subscriberId={id}>
        <ConditionsCard subscriberId={id} />
      </FollowUpGate>

      <FollowUpGate subscriberId={id}>
        <HealthRecordsEditor subscriberId={id} />
      </FollowUpGate>
    </PageContainer>
  );
}
