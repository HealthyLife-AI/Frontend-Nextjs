import { setRequestLocale } from "next-intl/server";
import { Care } from "@/components/patient/Care";

export default async function PatientCarePage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <Care />;
}
