"use client";

import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { remembered } from "@/lib/remembered";

/**
 * `useState` that starts from what this screen last showed under `key`. The
 * screen still loads as usual and replaces it. For signed-in dashboard
 * screens only: those never render on the server (AppShell), so starting from
 * memory cannot disagree with the server's HTML.
 *
 * Put filters and the page number in the key: moving to a combination already
 * seen shows its own rows, and never another one's.
 */
export function useRemembered<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => remembered.get(key, initial));
  const [shownKey, setShownKey] = useState(key);

  if (key !== shownKey) {
    setShownKey(key);
    if (remembered.has(key)) setValue(remembered.get(key, initial));
  }

  const set = useCallback<Dispatch<SetStateAction<T>>>(
    (next) =>
      setValue((current) => {
        const result = typeof next === "function" ? (next as (current: T) => T)(current) : next;
        remembered.set(key, result);
        return result;
      }),
    [key]
  );

  return [value, set];
}
