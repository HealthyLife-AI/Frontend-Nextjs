import { setRequestLocale } from "next-intl/server";
import { HealthRecord } from "@/components/patient/HealthRecord";

export default async function PatientHealthPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <HealthRecord />;
}
