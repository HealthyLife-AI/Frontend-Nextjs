"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { UserX } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { deleteOwnAccount } from "@/lib/nutritionists/api";

type Refusal = { kind: "patients"; count: number } | { kind: "admin" } | { kind: "error" } | null;

/**
 * FE-14: the nutritionist deletes her own account (DELETE /me/nutritionist-account).
 * Two steps: the button opens an inline confirmation that says what is deleted and
 * asks for her password (or her email, for an account created with Google). The
 * server refuses while she still has patients; that refusal says how many and links
 * to the patient list, since each patient is deleted from their own page first.
 */
export function DeleteAccountSection() {
  const t = useTranslations("settings.deleteAccount");
  const { authorizedFetch, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [refusal, setRefusal] = useState<Refusal>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete(event: React.FormEvent) {
    event.preventDefault();
    setFieldError(undefined);
    setRefusal(null);

    if (confirmation.trim() === "") {
      setFieldError(t("confirmationRequired"));
      return;
    }

    setDeleting(true);
    const result = await deleteOwnAccount(authorizedFetch, confirmation);
    setDeleting(false);

    if (result.ok) {
      await logout();
      router.replace("/login");
      return;
    }

    if (result.status === 422) {
      setFieldError(t("confirmationWrong"));
    } else if (result.status === 409 && result.error.code === "nutritionist_has_patients") {
      setRefusal({ kind: "patients", count: Number(result.error.patients ?? 0) });
    } else if (result.status === 409 && result.error.code === "admin_account") {
      setRefusal({ kind: "admin" });
    } else {
      setRefusal({ kind: "error" });
    }
  }

  return (
    <SettingsSection id="delete-account" icon={UserX} title={t("title")} description={t("description")}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-11 items-center justify-center rounded-field border border-danger/40 bg-card px-5 text-sm font-semibold text-danger transition-colors hover:bg-danger/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
        >
          {t("open")}
        </button>
      ) : (
        <form onSubmit={handleDelete} noValidate className="flex flex-col gap-4 rounded-[14px] border border-danger/30 bg-status-late-bg/40 p-4">
          <ul className="list-disc space-y-1 ps-5 text-sm text-ink">
            <li>{t("whatGoes")}</li>
            <li>{t("patientsFirst")}</li>
            <li>{t("noUndo")}</li>
          </ul>

          <TextField
            label={t("confirmationLabel")}
            hint={t("confirmationHint")}
            type="password"
            autoComplete="current-password"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            error={fieldError}
          />

          {refusal && (
            <p role="alert" className="text-sm font-semibold text-status-late-ink">
              {refusal.kind === "patients" && (
                <>
                  {t("hasPatients", { count: refusal.count })}{" "}
                  <Link href="/dashboard/patients" className="underline">
                    {t("toPatients")}
                  </Link>
                </>
              )}
              {refusal.kind === "admin" && t("admin")}
              {refusal.kind === "error" && t("failed")}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={deleting}
              aria-busy={deleting}
              className="inline-flex h-11 items-center justify-center rounded-field bg-danger px-5 text-sm font-semibold text-white transition-[filter] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2"
            >
              {deleting ? t("deleting") : t("confirm")}
            </button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setOpen(false);
                setConfirmation("");
                setFieldError(undefined);
                setRefusal(null);
              }}
              disabled={deleting}
            >
              {t("cancel")}
            </Button>
          </div>
        </form>
      )}
    </SettingsSection>
  );
}
