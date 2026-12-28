type Tone = "success" | "warning" | "danger" | "neutral" | "empty";

/** The dot in front of a part's name wears the same color as its piece of the bar. */
export const SPLIT_FILL: Record<Tone, string> = {
  success: "bg-status-on-track",
  warning: "bg-status-attention-fill",
  danger: "bg-status-late",
  neutral: "bg-ink-muted/30",
  empty: "bg-canvas ring-1 ring-inset ring-ink-muted/40",
};

export type SplitPart = { key: string; value: number; tone: Tone };

/**
 * One whole split into its parts, as a thin bar. It carries no text, so it is
 * hidden from screen readers and always sits with the list that names each
 * part and its number. A part at zero draws nothing; a small one stays visible.
 * `parts` is null while it loads: the bar holds its place.
 */
export function SplitBar({ parts }: { parts: SplitPart[] | null }) {
  return (
    <div className={`flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full ${parts ? "bg-divider" : "animate-pulse bg-ink-muted/10"}`} aria-hidden="true">
      {parts
        ?.filter((part) => part.value > 0)
        .map((part) => (
          <span key={part.key} className={`min-w-2 basis-0 rounded-[3px] ${SPLIT_FILL[part.tone]}`} style={{ flexGrow: part.value }} />
        ))}
    </div>
  );
}
