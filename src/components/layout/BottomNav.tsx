"use client";

import { CalendarClock, LayoutGrid, Menu, MessageSquareMore, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useOpenRequests } from "@/components/quickRequests/OpenRequestsProvider";

const ITEMS = [
  { href: "/dashboard", labelKey: "dashboard", icon: LayoutGrid },
  { href: "/dashboard/patients", labelKey: "patients", icon: Users },
  { href: "/dashboard/appointments", labelKey: "appointments", icon: CalendarClock },
  { href: "/dashboard/requests", labelKey: "requests", icon: MessageSquareMore },
] as const;

/** The plan designer keeps its own bar (total, save, activate) at the foot of the screen. */
export const hasOwnBottomBar = (pathname: string) => /^\/dashboard\/patients\/[^/]+\/plan$/.test(pathname);

const cell = "relative flex min-w-0 flex-auto flex-col items-center justify-center gap-1 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40";

/**
 * Below `lg` the sidebar is a drawer, so every move between pages took two
 * taps and hid what is there. The four places a nutritionist goes to between
 * visits sit at the thumb instead; "more" opens the drawer with the rest.
 * Alerts are not here: the header's bell is on every page.
 */
export function BottomNav({ onMore }: { onMore: () => void }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { count: openRequests } = useOpenRequests();

  if (hasOwnBottomBar(pathname)) return null;

  return (
    <nav
      data-app-nav
      aria-label={t("quick")}
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border/70 bg-card/95 px-[max(0.25rem,env(safe-area-inset-left))] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      {ITEMS.map(({ href, labelKey, icon: Icon }) => {
        const active = href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`${cell} h-16 ${active ? "text-primary" : "text-ink-muted"}`}>
            <span className={`relative flex h-7 w-12 items-center justify-center rounded-full ${active ? "bg-primary/10" : ""}`}>
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              {labelKey === "requests" && !!openRequests && (
                <span className="absolute -top-1 end-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-status-late px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-white" aria-label={t("openRequestsBadge", { count: openRequests })}>
                  {openRequests > 99 ? "99+" : openRequests}
                </span>
              )}
            </span>
            <span className="max-w-full truncate px-0.5">{t(labelKey)}</span>
          </Link>
        );
      })}
      <button type="button" onClick={onMore} className={`${cell} h-16 text-ink-muted`}>
        <span className="flex h-7 w-12 items-center justify-center">
          <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        {t("more")}
      </button>
    </nav>
  );
}
