import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PatientLoginForm } from "@/components/patient/PatientLoginForm";

export default async function PatientLoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("patient.login");
  const tCommon = await getTranslations("common");

  return (
    <main className="flex flex-1 flex-col justify-center gap-7 py-8">
      <Image src="/home/logo.webp" alt={tCommon("brandFull")} width={144} height={72} priority className="mx-auto h-auto w-28" />
      <div className="text-center">
        <h1 className="text-2xl font-bold text-ink">{t("title")}</h1>
        <p className="mt-2 text-sm text-ink-muted">{t("subtitle")}</p>
      </div>
      <div className="rounded-panel bg-card p-5 shadow-panel">
        <PatientLoginForm />
      </div>
    </main>
  );
}
