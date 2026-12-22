import { setRequestLocale } from "next-intl/server";
import { PatientProgress } from "@/components/patient/PatientProgress";

export default async function PatientProgressPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <PatientProgress />;
}
