import { setRequestLocale } from "next-intl/server";
import { WeekPlan } from "@/components/patient/WeekPlan";

export default async function PatientPlanPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <WeekPlan />;
}
