"use client";

import { useEffect, useSyncExternalStore, type CSSProperties } from "react";

/** A phone in either direction: narrow, or short and touched (landscape). */
export const PHONE_QUERY = "(max-width: 639px), (max-height: 500px) and (pointer: coarse)";

export function useIsPhone(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(PHONE_QUERY);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false
  );
}

/** "top:height" of what is left of the screen above the keyboard, "" when it can't be told (or the page is pinch-zoomed). */
function visibleArea(): string {
  const view = window.visualViewport;
  if (!view || Math.abs(view.scale - 1) > 0.01) return "";
  return `${Math.round(view.offsetTop)}:${Math.round(view.height)}`;
}

/**
 * The style that keeps a fixed layer inside the part of the screen the
 * on-screen keyboard leaves free. Neither `100vh` nor `100dvh` shrinks for the
 * keyboard, so a layer sized with them has its lower half underneath it.
 */
export function useVisibleAreaStyle(): CSSProperties | undefined {
  const area = useSyncExternalStore(
    (onChange) => {
      const view = window.visualViewport;
      view?.addEventListener("resize", onChange);
      view?.addEventListener("scroll", onChange);
      return () => {
        view?.removeEventListener("resize", onChange);
        view?.removeEventListener("scroll", onChange);
      };
    },
    visibleArea,
    () => ""
  );
  if (area === "") return undefined;
  const [top, height] = area.split(":").map(Number);
  return { top, height, bottom: "auto" };
}

let locks = 0;

/** Holds the page still behind an open layer. Counted, so a layer over a layer releases it once. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    locks += 1;
    document.documentElement.style.overflow = "hidden";
    return () => {
      locks -= 1;
      if (locks === 0) document.documentElement.style.overflow = "";
    };
  }, [active]);
}
