import { useId, type ReactNode } from "react";
import { CircleCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";

type Props = {
  title: string;
  /** Beside the title: the whole number, when the rows below are only some of it. */
  count?: number | null;
  link?: { href: string; label: string };
  children: ReactNode;
};

/** A card of the home page: what it is, how many, where the rest is. */
export function HomePanel({ title, count, link, children }: Props) {
  const id = useId();

  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-3 rounded-panel border border-border/70 bg-card p-4 shadow-panel sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="flex items-center gap-2 text-base font-bold text-ink">
          {title}
          {!!count && <span className="rounded-full bg-canvas px-2 py-0.5 text-[13px] tabular-nums text-ink-soft ring-1 ring-inset ring-border">{count}</span>}
        </h2>
        {link && (
          <Link href={link.href} className="tap text-[13px] font-bold text-mkt-teal-deep hover:underline">
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** A list with nothing in it, when that is good news. */
export function AllGood({ children }: { children: ReactNode }) {
  return (
    <p className="flex flex-1 items-center justify-center gap-2 py-6 text-center text-sm text-ink-soft">
      <CircleCheck size={20} strokeWidth={1.75} className="shrink-0 text-status-on-track" aria-hidden="true" />
      {children}
    </p>
  );
}
