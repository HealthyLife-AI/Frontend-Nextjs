import { setRequestLocale } from "next-intl/server";
import { PatientGate } from "@/components/patient/PatientGate";
import { PatientHeader } from "@/components/patient/PatientHeader";

export default async function PatientHomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <PatientGate>
      <PatientHeader />
    </PatientGate>
  );
}
