import type { Metadata, Viewport } from "next";
import { setRequestLocale } from "next-intl/server";
import { preconnect } from "react-dom";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { AppShell } from "@/components/layout/AppShell";
import { ClientMessages } from "@/i18n/ClientMessages";
import { API_ORIGIN } from "@/lib/apiOrigin";
import { PRIVATE_PAGE } from "@/lib/siteUrl";

export const metadata: Metadata = PRIVATE_PAGE;

// "cover" lets the bars at the foot of the screen fill to its edge; they pad themselves past the home indicator.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  if (API_ORIGIN) preconnect(API_ORIGIN, { crossOrigin: "anonymous" });

  return (
    <ClientMessages part="dashboard">
      <AuthProvider>
        <AppShell>{children}</AppShell>
      </AuthProvider>
    </ClientMessages>
  );
}
