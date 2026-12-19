import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { MealDetail } from "@/components/patient/MealDetail";
import { PatientGate } from "@/components/patient/PatientGate";

export default async function PatientMealPage({ params }: { params: Promise<{ locale: string; mealId: string }> }) {
  const { locale, mealId } = await params;
  setRequestLocale(locale);
  const id = Number(mealId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return (
    <PatientGate>
      <MealDetail mealId={id} />
    </PatientGate>
  );
}
