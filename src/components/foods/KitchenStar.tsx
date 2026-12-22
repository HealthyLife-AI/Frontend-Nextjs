"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Star } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { setKitchen } from "@/lib/foods/api";

/**
 * «مطبخي»: the star that puts a food in (or takes it out of) the nutritionist's kitchen. Optimistic, and put
 * back if the server refuses. Kept outside any other button: a row that is itself a button must place it beside.
 */
export function KitchenStar({ foodId, initial = false, onChange }: { foodId: number; initial?: boolean; onChange?: (inKitchen: boolean) => void }) {
  const t = useTranslations("kitchen");
  const { authorizedFetch } = useAuth();
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    const next = !on;
    setOn(next);
    setBusy(true);
    const result = await setKitchen(authorizedFetch, foodId, next);
    setBusy(false);
    if (!result.ok) {
      setOn(!next);
      return;
    }
    onChange?.(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? t("remove") : t("add")}
      title={on ? t("remove") : t("add")}
      className="inline-flex size-10 shrink-0 sm:size-8 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <Star size={16} strokeWidth={1.75} className={on ? "fill-primary text-primary" : ""} />
    </button>
  );
}
