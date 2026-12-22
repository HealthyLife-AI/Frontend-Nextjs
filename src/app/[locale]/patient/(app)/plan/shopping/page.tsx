import { setRequestLocale } from "next-intl/server";
import { ShoppingList } from "@/components/patient/ShoppingList";

export default async function PatientShoppingPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <ShoppingList />;
}
