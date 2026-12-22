"use client";

import { type CSSProperties, type ReactNode } from "react";
import { useInView } from "./useInView";

type Variant = "up" | "fade" | "scale" | "blur";

/**
 * Scroll-triggered entrance for the marketing homepage only (product
 * screens stay effect-free). Plays once, the first time the block
 * enters the viewport.
 *
 * The movement is a CSS transition (`[data-reveal]` in globals.css) that
 * `data-inview` starts, so the browser runs it off the main thread and no
 * animation library has to load before the page can be read.
 *
 * `data-inview` also starts the purely-CSS child animations (`.mkt-grow`,
 * `.mkt-ring`, `.mkt-draw`, `.mkt-rise`): one observer per block instead of
 * one per animated detail.
 *
 * Respects `prefers-reduced-motion`: globals.css shows the block at rest.
 */
export function Reveal({
  children,
  delayMs = 0,
  className = "",
  variant = "up",
  threshold,
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
  variant?: Variant;
  threshold?: number;
}) {
  // How far up the screen the block's top must come: a tenth, or `threshold`.
  const bottom = threshold === undefined ? 10 : Math.round(threshold * 100);
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0, rootMargin: `0px 0px -${bottom}% 0px` });

  return (
    <div
      ref={ref}
      data-reveal={variant}
      data-inview={inView ? "" : undefined}
      className={className}
      style={delayMs ? ({ "--reveal-delay": `${delayMs}ms` } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
