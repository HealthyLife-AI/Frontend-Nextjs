"use client";

import { FormEvent, useState } from "react";
import { Check, Circle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useRouter } from "@/i18n/navigation";
import { PASSWORD_RULES, passwordProblems } from "@/lib/patient/account";
import { usePatientAuth } from "./PatientAuthProvider";
import { CARD, PatientTitle } from "./PatientUi";
import { useSaver } from "./useSaver";

/** A new password, with the rules ticked off while typing. The field can be shown, so it is typed once. */
export function ChangePassword() {
  const t = useTranslations("patient.password");
  const { changePassword, user } = usePatientAuth();
  const { save, saving } = useSaver();
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [wrong, setWrong] = useState(false);
  const problems = passwordProblems(next);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setWrong(false);
    const saved = await save(
      () => changePassword(current, next),
      t("saved"),
      (error) => {
        if (error.errors?.current_password) {
          setWrong(true);
          return t("wrongCurrent");
        }
        return error.errors?.password ? t("refused") : null;
      }
    );
    if (saved) router.push("/patient/account");
  }

  return (
    <main className="flex flex-col gap-4">
      <PatientTitle title={t("title")} back="/patient/account" />
      <form onSubmit={submit} noValidate className={`${CARD} flex flex-col gap-5 p-5`}>
        {/* Lets a password manager save the new one under the right account. */}
        <input type="text" name="username" autoComplete="username" value={user?.username ?? ""} readOnly hidden />
        <TextField
          label={t("current")}
          type="password"
          autoComplete="current-password"
          dir="ltr"
          className="text-base"
          value={current}
          error={wrong ? t("wrongCurrent") : undefined}
          onChange={(e) => {
            setCurrent(e.target.value);
            setWrong(false);
          }}
        />
        <TextField label={t("new")} type="password" autoComplete="new-password" dir="ltr" className="text-base" value={next} onChange={(e) => setNext(e.target.value)} />
        <ul className="grid grid-cols-2 gap-2 text-sm">
          {PASSWORD_RULES.map((rule) => {
            const met = next !== "" && !problems.includes(rule);
            const Icon = met ? Check : Circle;
            return (
              <li key={rule} className={`flex items-center gap-1.5 ${met ? "font-medium text-status-on-track-ink" : "text-ink-muted"}`}>
                <Icon size={met ? 16 : 10} strokeWidth={2.25} className="w-4 shrink-0" aria-hidden="true" />
                {t(`rules.${rule}`)}
              </li>
            );
          })}
        </ul>
        <Button type="submit" isLoading={saving} disabled={!current || problems.length > 0} className="h-13 w-full text-base">
          {t("save")}
        </Button>
        <p className="text-center text-sm text-ink-muted">{t("others")}</p>
      </form>
    </main>
  );
}
