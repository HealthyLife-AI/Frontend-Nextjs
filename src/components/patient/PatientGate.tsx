"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { usePatientAuth } from "./PatientAuthProvider";

/**
 * Renders the patient pages only with a patient session; otherwise sends the
 * visitor to the patient sign-in. (The proxy already redirects when there is
 * no session cookie at all; this covers an expired or revoked one.)
 */
export function PatientGate({ children }: { children: React.ReactNode }) {
  const { status } = usePatientAuth();
  const router = useRouter();
  const t = useTranslations("patient");

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/patient/login");
  }, [status, router]);

  if (status !== "authenticated") {
    return (
      <p role="status" className="py-16 text-center text-sm text-ink-muted">
        {t("loading")}
      </p>
    );
  }

  return <>{children}</>;
}
