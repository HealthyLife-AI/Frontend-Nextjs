import { setRequestLocale } from "next-intl/server";
import { PatientGate } from "@/components/patient/PatientGate";
import { PatientHeader } from "@/components/patient/PatientHeader";
import { TodayPlan } from "@/components/patient/TodayPlan";

export default async function PatientHomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <PatientGate>
      <PatientHeader />
      <main className="mt-3">
        <TodayPlan />
      </main>
    </PatientGate>
  );
}
