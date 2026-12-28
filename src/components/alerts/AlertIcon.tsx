import { Award, CalendarX, ClipboardList, FileText, Flame, MessageSquareMore, Ruler, type LucideIcon } from "lucide-react";
import type { AlertType } from "@/lib/alerts/types";

const DANGER = "bg-status-late-bg text-status-late-ink";
const WARNING = "bg-status-attention-bg text-status-attention-ink";
const SUCCESS = "bg-status-on-track-bg text-status-on-track-ink";

const LOOK: Record<AlertType, { icon: LucideIcon; tone: string }> = {
  no_log: { icon: CalendarX, tone: DANGER },
  calories_exceeded: { icon: Flame, tone: WARNING },
  milestone: { icon: Award, tone: SUCCESS },
  measurement_overdue: { icon: Ruler, tone: WARNING },
  quick_request: { icon: MessageSquareMore, tone: WARNING },
  checkin_flag: { icon: ClipboardList, tone: WARNING },
  report_uploaded: { icon: FileText, tone: WARNING },
};

/** What an alert is about, at a glance. `className` sets its size; the text beside it says the same in words. */
export function AlertIcon({ type, className }: { type: AlertType; className: string }) {
  const { icon: Icon, tone } = LOOK[type];

  return (
    <span className={`flex shrink-0 items-center justify-center rounded-xl ${tone} ${className}`}>
      <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}
