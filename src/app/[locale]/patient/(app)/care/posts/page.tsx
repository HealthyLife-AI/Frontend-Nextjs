import { setRequestLocale } from "next-intl/server";
import { CarePosts } from "@/components/patient/CarePosts";

export default async function PatientPostsPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <CarePosts />;
}
