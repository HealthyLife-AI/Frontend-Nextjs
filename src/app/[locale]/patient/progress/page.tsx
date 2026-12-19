import { setRequestLocale } from "next-intl/server";
import { PatientGate } from "@/components/patient/PatientGate";
import { PatientHeader } from "@/components/patient/PatientHeader";
import { PatientNav } from "@/components/patient/PatientNav";
import { PatientProgress } from "@/components/patient/PatientProgress";

export default async function PatientProgressPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <PatientGate>
      <PatientHeader />
      <PatientNav />
      <PatientProgress />
    </PatientGate>
  );
}
