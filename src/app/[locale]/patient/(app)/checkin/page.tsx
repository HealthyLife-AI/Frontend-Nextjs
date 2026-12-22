import { setRequestLocale } from "next-intl/server";
import { Checkin } from "@/components/patient/Checkin";

export default async function PatientCheckinPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <Checkin />;
}
