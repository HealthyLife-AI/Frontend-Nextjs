"use client";

import { useSyncExternalStore } from "react";

/** Runs `onChange` every minute, and when the reader comes back to the page. */
export function everyMinute(onChange: () => void): () => void {
  const timer = setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

const read = () => Math.floor(Date.now() / 60_000);

/** The time now, to the minute, kept current while a screen stays open. */
export function useMinute(): Date {
  return new Date(useSyncExternalStore(everyMinute, read, read) * 60_000);
}
