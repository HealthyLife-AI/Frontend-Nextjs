"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { ServerUnreachable } from "@/components/auth/ServerUnreachable";
import { Sidebar } from "./Sidebar";
import { AppShellSkeleton } from "./AppShellSkeleton";
import { Header } from "./Header";
import { BottomNav, hasOwnBottomBar } from "./BottomNav";
import { PendingFoodsProvider } from "@/components/admin/PendingFoodsProvider";
import { UnreadAlertsProvider } from "@/components/alerts/UnreadAlertsProvider";
import { OpenRequestsProvider } from "@/components/quickRequests/OpenRequestsProvider";
import { NutritionistProfileProvider } from "@/components/nutritionists/NutritionistProfileProvider";
import { DeletionNotices } from "@/components/notices/DeletionNotices";
import { ProfileCompletionBanner } from "@/components/nutritionists/ProfileCompletionBanner";
import { EmailVerificationBanner } from "@/components/auth/EmailVerificationBanner";
import { RateLimitBanner } from "./RateLimitBanner";

/**
 * The one shared shell every dashboard role mounts (dashboard-builder
 * Step 1: "one component, parameterized by role" — the `user` prop is
 * that parameterization point; a future client/admin dashboard reuses
 * this same shell rather than forking it).
 *
 * Below `lg:`, the sidebar becomes an off-canvas drawer (dashboard-builder
 * Step 1: "persistent sidebar at desktop width, off-canvas drawer below
 * it") — `mobileNavOpen` is owned here since both Header (the toggle)
 * and Sidebar (the drawer + backdrop) need it. A nutritionist also gets the
 * bar of main pages at the foot of the screen (`BottomNav`).
 *
 * `src/proxy.ts` already blocks a request with no refresh-token
 * cookie before it ever reaches this component. This effect is the
 * second half of that gate: it catches the case the cookie check can't
 * (a cookie that exists but the API rejects — expired, revoked, reused),
 * which only surfaces once AuthProvider's silent refresh resolves to
 * `unauthenticated` client-side. A server that cannot answer is not that:
 * the page then waits for it.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, status, reconnect } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  // Admins and nutritionists use different screens (and different API
  // permissions) — land each on their own, whatever URL they arrive at.
  const isAdmin = user?.role === "admin";
  const onAdminPath = pathname === "/dashboard/admin" || pathname.startsWith("/dashboard/admin/");
  const wrongArea = status === "authenticated" && isAdmin !== onAdminPath;

  useEffect(() => {
    if (wrongArea) router.replace(isAdmin ? "/dashboard/admin" : "/dashboard");
  }, [wrongArea, isAdmin, router]);

  if (status === "unreachable") {
    return (
      <AppShellSkeleton>
        <ServerUnreachable reconnect={reconnect} />
      </AppShellSkeleton>
    );
  }

  if (status !== "authenticated" || wrongArea) {
    return <AppShellSkeleton />;
  }

  const shell = (
    <div className="relative min-h-screen bg-canvas">
      {/* Faint brand glow in the content area's top corner — the landing page's mint blobs, toned down for a work surface. */}
      <div
        className="pointer-events-none fixed -top-40 end-[-10rem] -z-0 h-[28rem] w-[28rem] rounded-full bg-mkt-mint/10 blur-3xl"
        aria-hidden="true"
      />
      <Sidebar user={user} open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
      <Header onMenuClick={() => setMobileNavOpen(true)} />
      {!isAdmin && <BottomNav onMore={() => setMobileNavOpen(true)} />}
      <main className={`relative min-h-screen pt-[72px] lg:ps-72 ${isAdmin || hasOwnBottomBar(pathname) ? "" : "max-lg:pb-[calc(4rem+env(safe-area-inset-bottom))]"}`}>
        <div key={pathname} className="animate-page-in mx-auto flex w-full max-w-7xl flex-col gap-5 p-4 sm:gap-7 sm:px-[max(2rem,env(safe-area-inset-left))] sm:py-8">
          <RateLimitBanner />
          {!isAdmin && <EmailVerificationBanner />}
          {!isAdmin && <ProfileCompletionBanner />}
          {!isAdmin && <DeletionNotices />}
          {children}
        </div>
      </main>
    </div>
  );

  // The pending-foods badge only exists for admins; nutritionists never
  // call the admin API (it would 403). The reverse holds for the profile:
  // it is a nutritionist endpoint, so only they get the provider.
  return isAdmin ? (
    <PendingFoodsProvider>{shell}</PendingFoodsProvider>
  ) : (
    <NutritionistProfileProvider>
      <OpenRequestsProvider>
        <UnreadAlertsProvider>{shell}</UnreadAlertsProvider>
      </OpenRequestsProvider>
    </NutritionistProfileProvider>
  );
}
