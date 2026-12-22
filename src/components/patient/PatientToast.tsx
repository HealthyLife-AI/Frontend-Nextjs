"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, CircleAlert } from "lucide-react";

type Toast = { id: number; text: string; tone: "ok" | "error"; action?: { label: string; run: () => void } };
type Show = (toast: Omit<Toast, "id">) => void;

const ToastContext = createContext<Show | null>(null);

/** A short confirmation above the tab bar, with an optional "undo". Stays longer when there is something to press. */
export function PatientToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const show = useCallback<Show>((next) => setToast({ ...next, id: Date.now() }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.action ? 7000 : 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const view = useMemo(() => {
    if (!toast) return null;
    const Icon = toast.tone === "ok" ? Check : CircleAlert;
    return (
      <div key={toast.id} className="animate-page-in pointer-events-auto flex min-h-13 w-full max-w-[448px] items-center gap-3 rounded-field bg-ink px-4 py-2 text-sm text-white shadow-float">
        <Icon size={18} strokeWidth={2} aria-hidden="true" className={toast.tone === "ok" ? "text-mkt-glow" : "text-mkt-amber-pale"} />
        <span className="flex-1">{toast.text}</span>
        {toast.action && (
          <button
            type="button"
            onClick={() => {
              toast.action?.run();
              setToast(null);
            }}
            className="-me-2 min-h-11 rounded-control px-3 font-bold text-mkt-glow"
          >
            {toast.action.label}
          </button>
        )}
      </div>
    );
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4"
      >
        {view}
      </div>
    </ToastContext.Provider>
  );
}

export function usePatientToast(): Show {
  const show = useContext(ToastContext);
  if (!show) throw new Error("usePatientToast must be used within PatientToastProvider");
  return show;
}
