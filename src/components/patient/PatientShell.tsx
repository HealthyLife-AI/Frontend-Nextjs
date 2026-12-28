"use client";

import { useEffect, type ReactNode } from "react";
import { ServerUnreachable } from "@/components/auth/ServerUnreachable";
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
 * away a visitor with no cookie; this covers an expired one, and a server
 * that cannot say whose cookie it is just now), the privacy
 * consent (BR-17, asked once for all pages) and the tab bar.
 */
export function PatientShell({ children }: { children: ReactNode }) {
  const { status, reconnect } = usePatientAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/patient/login");
  }, [status, router]);

  if (status === "unreachable") return <ServerUnreachable reconnect={reconnect} />;
  if (status !== "authenticated") return <PatientSkeleton hero />;

  return (
    <PatientToastProvider>
      <ConsentedPages>{children}</ConsentedPages>
    </PatientToastProvider>
  );
}

const ACCEPTED_KEY = "hl-consent-accepted";

/** Only that this account accepted, never health data. Storage may be blocked: then the page just waits. */
function hasAccepted(userId: number): boolean {
  try {
    return localStorage.getItem(ACCEPTED_KEY) === String(userId);
  } catch {
    return false;
  }
}

function rememberAccepted(userId: number): void {
  try {
    localStorage.setItem(ACCEPTED_KEY, String(userId));
  } catch {
    // Private browsing: nothing to do.
  }
}

function ConsentedPages({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = usePatientAuth();
  const consent = usePatientQuery("consent", getConsent);
  const accepted = consent.data?.required === false;

  useEffect(() => {
    if (accepted && user) rememberAccepted(user.id);
  }, [accepted, user]);

  // Someone who accepted before on this phone does not wait for the answer; it is still checked behind.
  if (consent.loading && !(user && hasAccepted(user.id))) return <PatientSkeleton hero />;
  if (!consent.data && consent.error) return <PatientError error={consent.error ?? "error"} onRetry={consent.reload} />;
  if (consent.data?.required) {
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
