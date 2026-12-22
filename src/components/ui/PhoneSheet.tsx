"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useIsPhone, useScrollLock, useVisibleAreaStyle } from "@/lib/useViewport";

/**
 * On a phone, a full-screen layer sized to the space above the keyboard; on
 * anything larger, just its children in place. For a search with results: in
 * the page, the keyboard covers the results and the page has to be scrolled
 * to reach them.
 *
 * The children fill the layer's height (`min-h-0 flex-1` on the part that
 * scrolls). Portalled to <body> for the reason given in `Dialog.tsx`.
 */
export function PhoneSheet({ title, closeLabel, onClose, children }: { title: string; closeLabel: string; onClose: () => void; children: ReactNode }) {
  const phone = useIsPhone();
  return phone ? (
    <Sheet title={title} closeLabel={closeLabel} onClose={onClose}>
      {children}
    </Sheet>
  ) : (
    children
  );
}

function Sheet({ title, closeLabel, onClose, children }: { title: string; closeLabel: string; onClose: () => void; children: ReactNode }) {
  const area = useVisibleAreaStyle();
  useScrollLock(true);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} style={area} className="fixed inset-0 z-[60] flex flex-col bg-card">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-divider py-1.5 ps-4 pe-2">
        <h2 className="min-w-0 truncate text-base font-bold text-ink">{title}</h2>
        <button type="button" onClick={onClose} aria-label={closeLabel} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-field text-ink-muted hover:bg-canvas hover:text-ink">
          <X size={20} strokeWidth={1.75} />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-[max(1rem,env(safe-area-inset-left))] py-4">{children}</div>
    </div>,
    document.body
  );
}
