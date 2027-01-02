"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Select } from "@/components/ui/Select";
import { callingCode, countryGroups } from "@/lib/clients/phone";

/**
 * The country of a phone number: picked by name, shown as its code alone. Drawn only behind the sign-in, never in the
 * server's HTML, so the browser's own country names cannot differ from it.
 */
export function CountryCodeSelect({ value, onChange }: { value: string; onChange: (country: string) => void }) {
  const t = useTranslations("clients.add");
  const locale = useLocale();
  const [groups] = useState(() => countryGroups(locale, value));

  /** +972 stands alone, as it always has: Palestinian numbers have it too. */
  const named = (country: string, name: string) => ({ PS: t("palestine"), IL: "" })[country] ?? name;

  return (
    <Select label={t("countryCode")} value={value} shown={callingCode(value)} onChange={(e) => onChange(e.target.value)}>
      {groups.map(({ group, countries }) => (
        <optgroup key={group} label={t(`countryGroups.${group}`)}>
          {countries.map(({ country, code, name }) => (
            <option key={country} value={country}>
              {`${named(country, name)} \u2066${code}\u2069`.trim()}
            </option>
          ))}
        </optgroup>
      ))}
    </Select>
  );
}
