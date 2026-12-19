"use client";

import { CalendarCheck, TrendingDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

/** The two patient pages: today's meals and weight/progress. */
export function PatientNav() {
  const t = useTranslations("patient.nav");
  const pathname = usePathname();
  const items = [
    { href: "/patient", label: t("today"), icon: CalendarCheck },
    { href: "/patient/progress", label: t("progress"), icon: TrendingDown },
  ];

  return (
    <nav className="grid grid-cols-2 gap-2 rounded-panel bg-card p-1.5 shadow-panel">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-field text-sm font-semibold ${
              active ? "bg-gradient-to-br from-primary to-mkt-teal-deep text-white" : "text-ink-muted"
            }`}
          >
            <Icon size={18} strokeWidth={1.75} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
