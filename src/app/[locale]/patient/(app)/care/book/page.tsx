import { setRequestLocale } from "next-intl/server";
import { BookAppointment } from "@/components/patient/BookAppointment";

export default async function PatientBookPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <BookAppointment />;
}
