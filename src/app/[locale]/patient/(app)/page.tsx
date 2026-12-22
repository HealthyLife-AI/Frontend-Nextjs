import { setRequestLocale } from "next-intl/server";
import { TodayPlan } from "@/components/patient/TodayPlan";

export default async function PatientHomePage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <TodayPlan />;
}
