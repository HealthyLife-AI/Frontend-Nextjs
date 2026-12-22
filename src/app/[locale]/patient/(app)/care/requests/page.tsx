import { setRequestLocale } from "next-intl/server";
import { CareRequests } from "@/components/patient/CareRequests";

export default async function PatientRequestsPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <CareRequests />;
}
