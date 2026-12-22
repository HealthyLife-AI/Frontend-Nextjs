import { setRequestLocale } from "next-intl/server";
import { Wellbeing } from "@/components/patient/Wellbeing";

export default async function PatientWellbeingPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <Wellbeing />;
}
