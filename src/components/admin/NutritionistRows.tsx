"use client";

import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Ago } from "@/components/ui/Ago";
import { Badge } from "@/components/ui/Badge";
import { LastActive } from "@/components/ui/LastActive";
import type { AdminNutritionist } from "@/lib/admin/api";
import { formatDay, formatShortDay } from "@/lib/format/date";
import { bareName } from "@/lib/format/text";

type Props = {
  nutritionist: AdminNutritionist;
  countries: Record<string, string>;
  locale: string;
  onCountry: (id: number, country: string) => void;
};

const joined = (n: AdminNutritionist, locale: string) => (n.created_at ? formatDay(n.created_at.slice(0, 10), locale) : "—");

/** Below `xl` the year is left out while it is this one, so the date fits under the name or beside the counts. */
const joinedShort = (n: AdminNutritionist, locale: string) =>
  n.created_at && new Date(n.created_at).getFullYear() === new Date().getFullYear() ? formatShortDay(n.created_at.slice(0, 10), locale) : joined(n, locale);

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-mkt-mint-bg to-mkt-sky/40 text-sm font-bold text-mkt-teal-deep ring-1 ring-mkt-mint-border/60" aria-hidden="true">
      {bareName(name).charAt(0)}
    </span>
  );
}

/** The name, the address and the clinic. The address is Latin text in an Arabic column: `bdi` inside a line keeps it on the name's side. */
function Identity({ nutritionist: n }: Pick<Props, "nutritionist">) {
  const t = useTranslations("admin");

  return (
    <>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="break-words font-bold leading-snug text-ink">{n.name}</span>
        {n.is_demo && <Badge tone="neutral">{t("demoBadge")}</Badge>}
      </span>
      <span className="text-xs text-ink-muted">
        <bdi className="break-all">{n.email}</bdi>
      </span>
      {n.clinic_name && <span className="text-xs text-ink-muted">{n.clinic_name}</span>}
    </>
  );
}

function CountrySelect({ nutritionist: n, countries, onCountry, className = "h-9 rounded-field border border-border bg-canvas px-2 text-xs text-ink outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" }: Omit<Props, "locale"> & { className?: string }) {
  const t = useTranslations("admin");

  return (
    <select
      value={n.country}
      onChange={(e) => onCountry(n.id, e.target.value)}
      aria-label={t("colCountry")}
      className={className}
    >
      {Object.entries(countries).map(([code, name]) => (
        <option key={code} value={code}>
          {code} · {name}
        </option>
      ))}
    </select>
  );
}

export function NutritionistRow({ nutritionist: n, countries, locale, onCountry }: Props) {
  const t = useTranslations("admin");

  return (
    <tr className="border-b border-divider last:border-0 hover:bg-mkt-mint-bg/40">
      <td className="px-4 py-3 xl:px-5">
        <div className="flex items-center gap-3">
          <Avatar name={n.name} />
          <div className="flex min-w-0 flex-col">
            <Identity nutritionist={n} />
            <span className="text-xs text-ink-muted xl:hidden">
              {t("colJoined")}: {joinedShort(n, locale)}
            </span>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-2 py-3 xl:px-3">
        {n.activity ? <LastActive activity={n.activity} at={n.last_active_at} /> : <span className="text-ink-muted">—</span>}
      </td>
      <td className="whitespace-nowrap px-2 py-3 xl:px-3">
        <span className="block font-bold tabular-nums text-ink">{n.clients_count}</span>
        <span className="text-xs text-ink-muted">{t("activeOfClients", { count: String(n.active_clients_count) })}</span>
      </td>
      <td className="whitespace-nowrap px-2 py-3 xl:px-3">
        <span className="block font-bold tabular-nums text-ink">{n.recipes_count ?? "—"}</span>
        {n.last_recipe_at ? (
          <span className="text-xs text-ink-muted max-xl:flex max-xl:flex-col">
            {t("colLastRecipe")} <Ago at={n.last_recipe_at} />
          </span>
        ) : (
          n.recipes_count === 0 && <span className="text-xs text-ink-muted">{t("noRecipes")}</span>
        )}
      </td>
      <td className="px-2 py-3 xl:px-3">
        <CountrySelect nutritionist={n} countries={countries} onCountry={onCountry} />
      </td>
      <td className="whitespace-nowrap px-5 py-3 text-ink-muted max-xl:hidden">{joined(n, locale)}</td>
    </tr>
  );
}

/** A figure over its name, in one of the small cells at the foot of a phone card. */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="flex flex-auto flex-col rounded-chip bg-canvas px-1 py-1.5">
      <span className="text-sm font-bold tabular-nums text-ink">{children}</span>
      <span className="text-[11px] leading-tight text-ink-muted">{label}</span>
    </span>
  );
}

/** The same facts on a phone, where the columns do not fit. The activity keeps one place on every card, so a scroll down reads it alone. */
export function NutritionistCard({ nutritionist: n, countries, locale, onCountry }: Props) {
  const t = useTranslations("admin");

  return (
    <li className="flex flex-col gap-3 px-4 py-4">
      <div className="flex items-start gap-3">
        <Avatar name={n.name} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Identity nutritionist={n} />
        </div>
        <div className="shrink-0">
          {n.activity ? <LastActive activity={n.activity} at={n.last_active_at} /> : <span className="text-ink-muted">—</span>}
        </div>
      </div>
      {/* The patients on one line, the recipes on the next. A bare count needs less room than a time or a date. */}
      <div className="grid grid-cols-[3fr_4fr_4fr] gap-1.5 text-center">
        <Fact label={t("colClients")}>{n.clients_count}</Fact>
        <Fact label={t("colActive")}>{n.active_clients_count}</Fact>
        <Fact label={t("colJoined")}>{joinedShort(n, locale)}</Fact>
        <Fact label={t("colRecipes")}>{n.recipes_count ?? "—"}</Fact>
        <Fact label={t("colLastRecipe")}>{n.last_recipe_at ? <Ago at={n.last_recipe_at} /> : "—"}</Fact>
        {/* The country changes here too: the phone's own picker opens over the cell, which only shows the choice. */}
        <span className="relative flex rounded-chip ring-1 ring-border focus-within:ring-2 focus-within:ring-primary">
          <span className="flex flex-auto" aria-hidden="true">
            <Fact label={t("colCountry")}>
              <span className="inline-flex items-center gap-1">
                {countries[n.country] ?? n.country}
                <ChevronDown size={14} strokeWidth={1.75} className="shrink-0 text-ink-muted" />
              </span>
            </Fact>
          </span>
          <CountrySelect nutritionist={n} countries={countries} onCountry={onCountry} className="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0" />
        </span>
      </div>
    </li>
  );
}
