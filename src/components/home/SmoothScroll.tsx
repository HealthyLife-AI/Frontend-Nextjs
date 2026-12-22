"use client";

import { useEffect } from "react";
import "lenis/dist/lenis.css";
import { prefersReducedMotion } from "./useInView";

/**
 * Lenis smooth scroll for the marketing homepage, for a mouse wheel or a
 * trackpad: a finger already scrolls smoothly, so a phone never downloads it.
 * It loads once the page is idle, and until then the browser scrolls as usual.
 *
 * Mounted by the homepage only: the dashboard keeps native scrolling, since
 * smooth-scrolling a working tool fights the user. Never loaded under
 * `prefers-reduced-motion`.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion() || !window.matchMedia("(pointer: fine)").matches) return;

    let lenis: { destroy: () => void } | null = null;
    let left = false;

    const cancel = onIdle(async () => {
      const { default: Lenis } = await import("lenis");
      // `anchors`: in-page links (the hero's "how it works") scroll through Lenis too.
      if (!left) lenis = new Lenis({ duration: 1.05, anchors: true, autoRaf: true });
    });

    return () => {
      left = true;
      cancel();
      lenis?.destroy();
    };
  }, []);

  return null;
}

/** Runs `task` when the page has nothing more urgent to do. Returns how to call it off. */
export function onIdle(task: () => void): () => void {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(task, { timeout: 3000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(task, 1200);
  return () => clearTimeout(id);
}
