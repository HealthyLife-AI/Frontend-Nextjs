"use client";

import { Apple, Bell, BrainCircuit, ChefHat, CalendarClock, CircleHelp, LayoutGrid, Lightbulb, LogOut, MessageSquareMore, Settings, Stethoscope, Users, UtensilsCrossed, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { ComponentType } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import type { AuthUser } from "@/lib/auth/types";
import { bareName } from "@/lib/format/text";
import { usePendingFoods } from "@/components/admin/PendingFoodsProvider";
import { useOpenRequests } from "@/components/quickRequests/OpenRequestsProvider";
import { LocaleSwitcher } from "./LocaleSwitcher";

type NavItem = {
  href: string;
  labelKey: "dashboard" | "patients" | "appointments" | "plans" | "foods" | "recipes" | "alerts" | "requests" | "posts" | "howItWorks" | "settings" | "adminOverview" | "adminFoods" | "adminNutritionists" | "adminPatients" | "adminAiUsage";
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", labelKey: "dashboard", icon: LayoutGrid },
  { href: "/dashboard/patients", labelKey: "patients", icon: Users },
  { href: "/dashboard/appointments", labelKey: "appointments", icon: CalendarClock },
  { href: "/dashboard/plans", labelKey: "plans", icon: UtensilsCrossed },
  { href: "/dashboard/foods", labelKey: "foods", icon: Apple },
  { href: "/dashboard/recipes", labelKey: "recipes", icon: ChefHat },
  { href: "/dashboard/alerts", labelKey: "alerts", icon: Bell },
  { href: "/dashboard/requests", labelKey: "requests", icon: MessageSquareMore },
  { href: "/dashboard/posts", labelKey: "posts", icon: Lightbulb },
  { href: "/dashboard/how-it-works", labelKey: "howItWorks", icon: CircleHelp },
  { href: "/dashboard/settings", labelKey: "settings", icon: Settings },
];

/** Admins get their own section — none of the nutritionist screens apply to them. */
const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard/admin", labelKey: "adminOverview", icon: LayoutGrid },
  { href: "/dashboard/admin/foods", labelKey: "adminFoods", icon: Apple },
  { href: "/dashboard/admin/nutritionists", labelKey: "adminNutritionists", icon: Stethoscope },
  { href: "/dashboard/admin/patients", labelKey: "adminPatients", icon: Users },
  { href: "/dashboard/admin/ai-usage", labelKey: "adminAiUsage", icon: BrainCircuit },
];

/**
 * Persistent nav rail at desktop width; below `lg:` an off-canvas drawer
 * driven by `open`/`onClose` from AppShell. Docked to the inline-start
 * edge via logical `start-0` (right in Arabic, left in English).
 *
 * Visual language follows the marketing page: the real HealthyLife logo
 * (`/home/logo.webp`, the Figma frame's own asset) instead of an icon +
 * text wordmark, the landing CTA's teal gradient for the active item, and
 * mint-tint hovers.
 *
 * The closed-drawer transform can't use a logical property (CSS has no
 * logical `translate`), so it's spelled out per direction — scoped under
 * `max-lg:` so it structurally can't match at desktop width, where a bare
 * `rtl:`/`ltr:` class used to win over `lg:translate-x-0` by stylesheet
 * order and push the rail off-screen.
 */
export function Sidebar({
  user,
  open,
  onClose,
}: {
  user: AuthUser | null;
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("nav");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  // Outside PendingFoodsProvider (nutritionists) this is the context default: null.
  const { count: pendingFoods } = usePendingFoods();
  // Phase 1, E6: likewise only inside the nutritionist's provider.
  const { count: openRequests } = useOpenRequests();

  const items = user?.role === "admin" ? ADMIN_NAV_ITEMS : NAV_ITEMS;

  const activeHref = items
    .map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];

  async function handleSignOut() {
    await logout();
    router.push("/login");
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-ink/40 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        // Item F: dropped when printing a plan — the sheet is the document.
        data-app-nav
        className={`fixed inset-y-0 start-0 z-40 flex w-72 flex-col border-e border-border/70 bg-card transition-transform duration-300 ${
          open ? "translate-x-0" : "max-lg:rtl:translate-x-full max-lg:ltr:-translate-x-full"
        }`}
      >
        {/* Soft brand wash behind the logo — the landing page's mint blobs, scaled down. */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-mkt-mint-bg to-transparent"
          aria-hidden="true"
        />

        <div className="relative flex items-center justify-between px-5 pt-5 pb-4">
          <Link href={user?.role === "admin" ? "/dashboard/admin" : "/dashboard"} onClick={onClose} className="flex items-center">
            <Image src="/home/logo.webp" alt={tCommon("brandFull")} width={112} height={56} priority className="h-14 w-auto" />
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-field text-ink-muted hover:bg-canvas hover:text-ink lg:hidden"
            aria-label={t("closeMenu")}
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative flex flex-1 flex-col gap-2 overflow-y-auto px-4">
          <span className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            {user?.role === "admin" ? t("adminMenu") : t("menu")}
          </span>

          <nav className="flex flex-col gap-1">
            {items.map(({ href, labelKey, icon: Icon }) => {
              const isActive = href === activeHref;

              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onClose}
                  aria-current={isActive ? "page" : undefined}
                  className={`group flex h-12 items-center gap-3 rounded-field px-3.5 text-[15px] font-semibold transition-all ${
                    isActive
                      ? "bg-gradient-to-br from-primary to-mkt-teal-deep text-white shadow-brand"
                      : "text-ink-muted hover:bg-mkt-mint-bg hover:text-mkt-teal-deep"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-[10px] transition-colors ${
                      isActive ? "bg-white/15" : "bg-canvas group-hover:bg-white"
                    }`}
                  >
                    <Icon size={18} strokeWidth={1.9} />
                  </span>
                  <span className="flex-1">{t(labelKey)}</span>
                  {labelKey === "requests" && !!openRequests && (
                    <span
                      className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums ${
                        isActive ? "bg-white text-mkt-teal-deep" : "bg-status-late text-white"
                      }`}
                      aria-label={t("openRequestsBadge", { count: openRequests })}
                      title={t("openRequestsBadge", { count: openRequests })}
                    >
                      {openRequests > 99 ? "99+" : openRequests}
                    </span>
                  )}
                  {/* The review queue lives on the admin overview. */}
                  {labelKey === "adminOverview" && !!pendingFoods && (
                    <span
                      className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums ${
                        isActive ? "bg-white text-mkt-teal-deep" : "bg-status-attention text-white"
                      }`}
                      aria-label={t("pendingFoodsBadge", { count: pendingFoods })}
                      title={t("pendingFoodsBadge", { count: pendingFoods })}
                    >
                      {pendingFoods > 99 ? "99+" : pendingFoods}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Header hides its switcher below `sm:` — this keeps locale reachable on phones. */}
          <div className="mt-4 px-3 sm:hidden">
            <LocaleSwitcher />
          </div>
        </div>

        {user && (
          <div className="relative p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <span className="mb-2 block px-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              {t("account")}
            </span>
            <div className="flex items-center gap-3 rounded-panel border border-border/70 bg-gradient-to-br from-card to-mkt-mint-bg p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-mkt-teal-deep text-sm font-bold text-white shadow-brand">
                {bareName(user.name).charAt(0)}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-bold text-ink">{user.name}</span>
                <span className="truncate text-xs text-ink-muted" dir="ltr">{user.email}</span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-field text-ink-muted transition-colors hover:bg-status-late-bg hover:text-status-late"
                aria-label={t("signOut")}
                title={t("signOut")}
              >
                <LogOut size={17} strokeWidth={1.9} className="rtl:-scale-x-100" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
