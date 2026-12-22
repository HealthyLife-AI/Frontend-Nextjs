import { setRequestLocale } from "next-intl/server";
import { LogFood } from "@/components/patient/LogFood";

export default async function PatientLogFoodPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <LogFood />;
}
