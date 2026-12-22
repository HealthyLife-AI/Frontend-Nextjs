import { setRequestLocale } from "next-intl/server";
import { CareReviews } from "@/components/patient/CareReviews";

export default async function PatientReviewsPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <CareReviews />;
}
