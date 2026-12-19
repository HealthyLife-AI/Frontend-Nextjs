import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { patientManifest } from "@/lib/patient/install";

/** The patient pages' web app manifest, per language (start URL, direction, name). */
export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const lang = locale === "en" ? "en" : "ar";
  const t = await getTranslations({ locale: lang, namespace: "patient" });

  return NextResponse.json(patientManifest(lang, t("appName")), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" },
  });
}
