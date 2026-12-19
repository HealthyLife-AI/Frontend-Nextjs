"use client";

import { FormEvent, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { TextField } from "@/components/ui/TextField";
import { Button } from "@/components/ui/Button";
import { loginFailureKey } from "@/lib/patient/access";
import { usePatientAuth } from "./PatientAuthProvider";

/** Patient sign-in with the username and password the nutritionist sent. */
export function PatientLoginForm() {
  const t = useTranslations("patient.login");
  const { login, status } = usePatientAuth();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") router.replace("/patient");
  }, [status, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const result = await login(username.trim(), password);
    if (result.ok) {
      router.replace("/patient");
      return;
    }

    setError(t(`errors.${loginFailureKey(result.status, result.code)}`));
    setSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <TextField
        label={t("username")}
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        dir="ltr"
        required
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
      <TextField
        label={t("password")}
        type="password"
        name="password"
        autoComplete="current-password"
        dir="ltr"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {error && (
        <p role="alert" className="rounded-field border border-status-late/20 bg-status-late-bg px-3.5 py-2.5 text-sm text-status-late-ink">
          {error}
        </p>
      )}

      <Button type="submit" isLoading={submitting} disabled={!username.trim() || !password} className="h-12 w-full text-[15px]">
        {t("submit")}
      </Button>
      <p className="text-center text-sm text-ink-muted">{t("help")}</p>
    </form>
  );
}
