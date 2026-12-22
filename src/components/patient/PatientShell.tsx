"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { getConsent } from "@/lib/patient/api";
import { patientCache } from "@/lib/patient/cache";
import { ConsentCard } from "./ConsentCard";
import { usePatientAuth } from "./PatientAuthProvider";
import { PatientTabBar } from "./PatientTabBar";
import { PatientToastProvider } from "./PatientToast";
import { PatientError, PatientSkeleton } from "./PatientUi";
import { usePatientQuery } from "./usePatientQuery";

/** Screens with one job and their own button at the bottom: no tab bar over it. */
const FOCUSED = ["/patient/meals/", "/patient/log", "/patient/checkin", "/patient/care/book"];

/**
 * Around every signed-in page: the session check (the proxy already turns
 * away a visitor with no cookie; this covers an expired one), the privacy
 * consent (BR-17, asked once for all pages) and the tab bar.
 */
export function PatientShell({ children }: { children: ReactNode }) {
  const { status } = usePatientAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/patient/login");
  }, [status, router]);

  if (status !== "authenticated") return <PatientSkeleton hero />;

  return (
    <PatientToastProvider>
      <ConsentedPages>{children}</ConsentedPages>
    </PatientToastProvider>
  );
}

function ConsentedPages({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const consent = usePatientQuery("consent", getConsent);

  if (consent.loading) return <PatientSkeleton hero />;
  if (!consent.data) return <PatientError error={consent.error ?? "error"} onRetry={consent.reload} />;
  if (consent.data.required) {
    return (
      <ConsentCard
        consent={consent.data}
        onAccepted={() => patientCache.set<typeof consent.data>("consent", (current) => ({ ...current, required: false }))}
      />
    );
  }
  if (FOCUSED.some((path) => pathname.startsWith(path))) return <>{children}</>;

  return (
    <>
      <div className="pb-24">{children}</div>
      <PatientTabBar />
    </>
  );
}
