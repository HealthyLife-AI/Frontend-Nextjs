import type { Metadata, Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PatientAuthProvider } from "@/components/patient/PatientAuthProvider";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "patient" });

  return { title: t("title"), robots: { index: false, follow: false } };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/**
 * The patient's web app (no iOS app yet, Android not in the store): one
 * narrow column sized for a phone, its own session (PatientAuthProvider),
 * no dashboard chrome. Not indexed by search engines.
 */
export default async function PatientLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <PatientAuthProvider>
      <div className="min-h-dvh bg-canvas">
        <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
          {children}
        </div>
      </div>
    </PatientAuthProvider>
  );
}
