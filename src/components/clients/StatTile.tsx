import type { ComponentType } from "react";
import { useLocale } from "next-intl";

type Tone = "primary" | "success" | "warning" | "danger";

const TONE_CLASSES: Record<Tone, { chip: string; glow: string }> = {
  primary: { chip: "bg-mkt-mint-bg text-mkt-teal-deep", glow: "bg-mkt-mint/15" },
  success: { chip: "bg-status-on-track-bg text-status-on-track", glow: "bg-status-on-track/10" },
  warning: { chip: "bg-status-attention-bg text-status-attention", glow: "bg-status-attention/10" },
  danger: { chip: "bg-status-late-bg text-status-late", glow: "bg-status-late/10" },
};

/**
 * dashboard-builder Step 2: icon inside a tinted chip (icon + tint drawn
 * from the SAME semantic token, never independently chosen colors), a
 * large tabular-figures number, and a short label. Styled after the
 * landing page's feature cards — soft corner glow in the tone color,
 * lift on hover. The number is grouped ("7,851", not "7851") in Latin
 * digits, like every other figure on the dashboard. On a phone the icon sits
 * beside the number, so the five tiles do not push the page's list off screen.
 */
export function StatTile({
  icon: Icon,
  value,
  label,
  tone,
}: {
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  /** null while it loads. */
  value: number | null;
  label: string;
  tone: Tone;
}) {
  const classes = TONE_CLASSES[tone];
  const locale = useLocale();
  const formatted = new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-GB").format(value ?? 0);

  return (
    <div className="group relative flex items-center gap-3 overflow-hidden rounded-panel border border-border/70 bg-card p-3 sm:flex-col sm:items-stretch sm:gap-4 sm:p-5 shadow-panel transition-all hover:-translate-y-0.5 hover:shadow-panel-hover">
      <div
        className={`pointer-events-none absolute -top-10 -end-10 h-28 w-28 rounded-full blur-2xl ${classes.glow}`}
        aria-hidden="true"
      />
      <div className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] sm:h-11 sm:w-11 ${classes.chip}`}>
        <Icon size={21} strokeWidth={1.9} />
      </div>
      <div className="relative flex min-w-0 flex-col gap-0.5">
        {value === null ? (
          <span className="h-7 w-12 animate-pulse rounded-chip bg-ink-muted/10" aria-hidden="true" />
        ) : (
          <span className="text-2xl font-extrabold sm:text-[28px] leading-none tabular-nums text-ink">{formatted}</span>
        )}
        <span className="text-[13px] font-medium leading-snug text-ink-muted sm:text-sm">{label}</span>
      </div>
    </div>
  );
}
