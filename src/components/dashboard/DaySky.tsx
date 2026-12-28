import type { CSSProperties } from "react";
import { Moon } from "lucide-react";
import type { DayArc } from "@/lib/home/day";

type Props = {
  /** Null while the clinic's time zone loads: the sky and the path hold their place. */
  arc: DayArc | null;
  hour: (hour: number) => string;
  /** The time written over the next appointment, unless another one is right beside it. */
  nextTime: string | null;
  /** Shown when the mouse rests on a dot: when, and with whom. */
  about: (id: number) => string;
};

/** The path is y = 4x(1 − x): x from the side the text starts, y from the horizon. */
const along = (at: number): CSSProperties => ({ insetInlineStart: `${at * 100}%`, bottom: `${400 * at * (1 - at)}%` });
const WITH_SUN: CSSProperties = { insetInlineStart: "calc(var(--sun) * 100%)", bottom: "calc(var(--sun) * (1 - var(--sun)) * 400%)" };
/** Low sun, warm horizon. */
const WARMTH: CSSProperties = { opacity: "calc(1 - 4 * var(--sun) * (1 - var(--sun)))" };

/** Falls off softly: a straight fade leaves a visible disc, and a muddy one over the blue. */
const GLOW =
  "bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-mkt-amber-pale)_60%,transparent),color-mix(in_srgb,var(--color-mkt-amber-pale)_30%,transparent)_30%,color-mix(in_srgb,var(--color-mkt-amber-pale)_9%,transparent)_62%,transparent)]";

/** A point without a size: what is inside sits centred on it, in both directions of text. */
const POINT = "absolute flex size-0 items-center justify-center";

/** The path's own box: its foot is the horizon. */
const PATH_BOX = "absolute inset-x-9 bottom-0 h-20 sm:inset-x-11 sm:h-24";
const PATH = "M0 100 Q50 -100 100 100";

const DOT = {
  done: "size-3 border-2 border-primary bg-card",
  later: "size-3 bg-primary ring-2 ring-card",
  next: "size-3.5 bg-primary ring-4 ring-primary/20",
} as const;

const STARS = ["start-[9%] top-16 size-1", "start-[24%] top-5 size-0.5", "start-[37%] top-9 size-1", "start-[52%] top-4 size-0.5", "start-[63%] top-10 size-1", "start-[76%] top-6 size-0.5", "start-[93%] top-14 size-1"];

/**
 * The day drawn as the sun's path: the part behind it is solid, each dot is one
 * of today's appointments (a ring once it is over), and at night the moon takes
 * the path. A picture only (hidden from screen readers): `DayCard` says the
 * same in words.
 */
export function DaySky({ arc, hour, nextTime, about }: Props) {
  const night = arc?.night ?? false;
  const nextAt = arc?.dots.find((dot) => dot.state === "next")?.at;
  const roomForTime = arc?.dots.every((dot) => dot.at === nextAt || Math.abs(dot.at - (nextAt ?? 0)) > 0.14);

  return (
    <div aria-hidden="true" style={{ "--sun": arc?.at ?? 0 } as CSSProperties} className={arc ? "animate-sunrise" : ""}>
      <div className="relative h-[9.5rem] border-b border-primary/25 sm:h-[10.5rem]">
        {/* The sky ends at the horizon, so a rising or setting sun shows only its upper part. */}
        <div className={`absolute inset-0 overflow-hidden bg-gradient-to-b ${night ? "from-mkt-teal-pale/70 via-mkt-sky/35 to-mkt-mint-bg" : "from-mkt-sky/50 via-mkt-sky/15 to-mkt-mint-bg"}`}>
          {night ? (
            STARS.map((place) => <span key={place} className={`absolute rounded-full bg-card ${place}`} />)
          ) : (
            <span className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-mkt-amber-pale/50 to-transparent" style={WARMTH} />
          )}
          <div className={PATH_BOX}>
            {arc && (
              <span className={POINT} style={WITH_SUN}>
                <span className={`shrink-0 rounded-full ${night ? "size-56 bg-[radial-gradient(closest-side,var(--color-card),transparent)] opacity-70" : `size-72 ${GLOW}`}`} />
              </span>
            )}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" className="absolute inset-0 size-full overflow-visible stroke-primary rtl:-scale-x-100">
              <path d={PATH} vectorEffect="non-scaling-stroke" strokeWidth={2} strokeLinecap="round" strokeDasharray="1 7" className="opacity-60" />
              {arc && !night && <path d={PATH} vectorEffect="non-scaling-stroke" strokeWidth={2.5} strokeLinecap="round" style={{ clipPath: "inset(-10% calc((1 - var(--sun)) * 100%) -10% -10%)" }} />}
            </svg>
            {arc && (
              <span className={POINT} style={WITH_SUN}>
                {night ? (
                  <Moon size={30} strokeWidth={1.5} className="shrink-0 fill-card text-mkt-teal-deep" />
                ) : (
                  <span className="size-9 shrink-0 rounded-full bg-[radial-gradient(circle,var(--color-card)_20%,var(--color-mkt-amber-pale)_75%)] ring-[5px] ring-mkt-amber-pale/35" />
                )}
              </span>
            )}
          </div>
        </div>

        <div className={PATH_BOX}>
          {arc?.dots.map((dot) => (
            <span key={dot.id} className={POINT} style={along(dot.at)}>
              <span title={about(dot.id)} className={`relative shrink-0 rounded-full after:absolute after:-inset-2 ${DOT[dot.state]}`} />
              {dot.state === "next" && roomForTime && (
                <span className="absolute bottom-4 whitespace-nowrap rounded-full bg-card px-2 py-0.5 text-xs font-bold tabular-nums text-ink shadow-panel">{nextTime}</span>
              )}
            </span>
          ))}
        </div>
      </div>

      <div className="relative mx-9 h-7 sm:mx-11">
        {arc?.ticks.map((tick) => (
          <span key={tick.hour} className={`${POINT} top-4`} style={{ insetInlineStart: `${tick.at * 100}%` }}>
            <span className="whitespace-nowrap text-[11px] tabular-nums text-ink-soft">{hour(tick.hour)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
