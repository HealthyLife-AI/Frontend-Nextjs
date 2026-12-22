import { setRequestLocale } from "next-intl/server";
import { FoodPreferences } from "@/components/patient/FoodPreferences";

export default async function PatientFoodPreferencesPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <FoodPreferences />;
}
