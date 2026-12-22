import { setRequestLocale } from "next-intl/server";
import { Notifications } from "@/components/patient/Notifications";

export default async function PatientNotificationsPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <Notifications />;
}
