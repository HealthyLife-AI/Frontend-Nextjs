"use client";

import { useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "./useInView";

/**
 * A figure that counts up to itself when it scrolls into view.
 *
 * The copy is not touched: the server renders the translated string as
 * it stands (so a crawler, a no-JS visitor and a reduced-motion visitor
 * all read the real number), and the count only rewrites the digits on
 * the way up, landing on the original string character for character.
 *
 * The number is read out of the string rather than passed separately,
 * because these values live in `messages/{ar,en}.json` with their own
 * prefix/suffix — `"7,800+"` in English, `"+7,800"` in Arabic. Grouping
 * and decimals are reproduced from the source string, never from the
 * locale, so an Arabic page keeps the Western digits and ASCII comma the
 * message file uses instead of switching to Arabic-Indic numerals
 * mid-count.
 *
 * Anything that is not a single plain number is left completely alone —
 * `"06:00"` is a clock time, not a quantity, and a leading zero means
 * the formatting is deliberate.
 */
const NUMBER = /^(\D*?)(\d[\d,.]*)(\D*)$/u;

export function CountUp({
  value,
  className = "",
  durationSeconds = 1.6,
  dir,
}: {
  value: string;
  className?: string;
  durationSeconds?: number;
  /** Pinned to "ltr" where a figure keeps its Western digit order inside an RTL line. */
  dir?: "ltr" | "rtl";
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const match = NUMBER.exec(value);
    if (!match) return;

    const [, prefix, raw, suffix] = match;
    const plain = raw.replace(/,/g, "");
    if (/^0\d/.test(plain)) return;

    const target = Number.parseFloat(plain);
    if (!Number.isFinite(target)) return;

    const grouped = raw.includes(",");
    const decimals = plain.includes(".") ? (plain.split(".")[1]?.length ?? 0) : 0;
    const format = (n: number) =>
      grouped
        ? n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : n.toFixed(decimals);

    let frame = 0;
    const run = () => {
      const start = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / (durationSeconds * 1000));
        const n = target * (1 - (1 - progress) ** 2);
        // Lands on the message string itself, so the final text is the
        // translation and not something this component formatted.
        el.textContent = progress === 1 ? value : prefix + format(decimals === 0 ? Math.round(n) : n) + suffix;
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };

    el.textContent = prefix + format(0) + suffix;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        run();
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = value;
    };
  }, [value, durationSeconds]);

  return (
    <span ref={ref} className={className} dir={dir}>
      {value}
    </span>
  );
}
