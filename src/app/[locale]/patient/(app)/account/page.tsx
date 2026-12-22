import { setRequestLocale } from "next-intl/server";
import { PatientAccount } from "@/components/patient/PatientAccount";

export default async function PatientAccountPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <PatientAccount />;
}
