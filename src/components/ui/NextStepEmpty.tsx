import type { ComponentType, ReactNode } from "react";
import { Link } from "@/i18n/navigation";

type Props = {
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  title: string;
  body: string;
  /** The next step: a link, or a button when it opens a dialog on the page. */
  action?: { label: string; href: string } | { label: string; onClick: () => void };
  /** Extra content under the button (a hint, a second link). */
  children?: ReactNode;
};

const BUTTON =
  "inline-flex h-11 items-center justify-center rounded-field bg-gradient-to-br from-primary to-mkt-teal-deep px-5 text-sm font-bold text-white shadow-brand transition-all hover:brightness-110 active:scale-[0.98]";

/**
 * An empty list that says what it is for and what to do next, with the one
 * button that does it (first-run guidance: an empty page is never a dead end).
 */
export function NextStepEmpty({ icon: Icon, title, body, action, children }: Props) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon size={22} strokeWidth={1.75} />
      </div>
      <h2 className="text-base font-bold text-ink">{title}</h2>
      <p className="max-w-sm text-sm leading-relaxed text-ink-muted">{body}</p>
      {action &&
        ("href" in action ? (
          <Link href={action.href} className={BUTTON}>
            {action.label}
          </Link>
        ) : (
          <button type="button" onClick={action.onClick} className={BUTTON}>
            {action.label}
          </button>
        ))}
      {children}
    </div>
  );
}
