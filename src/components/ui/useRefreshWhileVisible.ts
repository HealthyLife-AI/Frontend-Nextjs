"use client";

import { useEffect } from "react";

/**
 * Runs `refresh` now, every `ms` while the page is on screen, and again when
 * the reader comes back to it. A tab left behind others stays quiet: its calls
 * renewed the session for as long as the computer was on, and the admin's list
 * (last activity) would have read that as someone at work.
 */
export function useRefreshWhileVisible(refresh: () => void, ms: number) {
  useEffect(() => {
    refresh();
    const ifVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const timer = setInterval(ifVisible, ms);
    document.addEventListener("visibilitychange", ifVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ifVisible);
    };
  }, [refresh, ms]);
}
