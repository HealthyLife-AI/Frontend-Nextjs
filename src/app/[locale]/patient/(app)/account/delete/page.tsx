import { setRequestLocale } from "next-intl/server";
import { DeleteAccount } from "@/components/patient/DeleteAccount";

export default async function PatientDeletePage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <DeleteAccount />;
}
