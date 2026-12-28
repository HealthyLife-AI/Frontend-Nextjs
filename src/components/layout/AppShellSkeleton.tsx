import type { ReactNode } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/Skeleton";

/**
 * The dashboard's frame while the session is being checked. It is part of the
 * page's static HTML, so the layout is on screen at once and only its content
 * arrives later. Same measures as Sidebar and Header. `children` take the
 * content's place when there is something to say instead of waiting.
 */
export function AppShellSkeleton({ children }: { children?: ReactNode }) {
  const t = useTranslations("common");

  return (
    <div className="min-h-screen bg-canvas">
      <div className="fixed inset-y-0 start-0 hidden w-72 flex-col border-e border-border/70 bg-card lg:flex">
        <div className="bg-gradient-to-b from-mkt-mint-bg to-transparent px-5 pb-4 pt-5">
          <Image src="/home/logo.webp" alt={t("brandFull")} width={112} height={56} priority className="h-14 w-auto" />
        </div>
        <div className="flex flex-col gap-1 px-4 pt-8" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className="flex h-12 items-center gap-3 px-3.5">
              <span className="h-8 w-8 rounded-[10px] bg-canvas" />
              <span className="h-3 w-28 rounded-full bg-ink-muted/10" />
            </span>
          ))}
        </div>
      </div>
      <div className="fixed inset-x-0 top-0 h-[72px] border-b border-border/60 bg-card lg:start-72" aria-hidden="true" />
      <div className="px-4 pt-[104px] sm:px-8 lg:ps-80">
        {children ?? <Skeleton rows={4} rowClass="h-28 rounded-panel" />}
      </div>
    </div>
  );
}
