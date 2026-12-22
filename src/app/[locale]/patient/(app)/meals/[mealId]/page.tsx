import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { MealDetail } from "@/components/patient/MealDetail";

export default async function PatientMealPage({ params }: { params: Promise<{ locale: string; mealId: string }> }) {
  const { locale, mealId } = await params;
  setRequestLocale(locale);
  const id = Number(mealId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return <MealDetail mealId={id} />;
}
