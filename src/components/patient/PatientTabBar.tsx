"use client";

import { CalendarDays, CircleUserRound, House, MessageCircleHeart, TrendingUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { getUnreadCount } from "@/lib/patient/api";
import { usePatientQuery } from "./usePatientQuery";

const TABS = [
  { href: "/patient", key: "today", icon: House },
  { href: "/patient/plan", key: "plan", icon: CalendarDays },
  { href: "/patient/progress", key: "progress", icon: TrendingUp },
  { href: "/patient/care", key: "care", icon: MessageCircleHeart },
  { href: "/patient/account", key: "account", icon: CircleUserRound },
] as const;

/** The main sections, always under the thumb. */
export function PatientTabBar() {
  const t = useTranslations("patient.nav");
  const pathname = usePathname();
  const unread = usePatientQuery("unread", getUnreadCount).data?.unread ?? 0;

  return (
    <nav aria-label={t("label")} className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto flex max-w-[480px] px-1">
        {TABS.map(({ href, key, icon: Icon }) => {
          const active = href === "/patient" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={key} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs ${active ? "font-bold text-mkt-teal-deep" : "font-medium text-ink-muted"}`}
              >
                <span className={`relative flex h-7 w-14 items-center justify-center rounded-full transition-colors ${active ? "bg-primary/12" : ""}`}>
                  <Icon size={21} strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />
                  {key === "account" && unread > 0 && <span className="absolute end-3 top-0.5 size-2.5 rounded-full border-2 border-card bg-danger" />}
                </span>
                {t(key)}
                {key === "account" && unread > 0 && <span className="sr-only">{t("unread", { count: unread })}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
