import { setRequestLocale } from "next-intl/server";
import { ChangePassword } from "@/components/patient/ChangePassword";

export default async function PatientPasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <ChangePassword />;
}
