"use client";

import { useEffect, useRef, useState } from "react";

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** easeInOutCubic, the curve every chart draws with. */
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** True once the element's top has reached 70% of the viewport height. Fires once, then stops listening. */
export function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (reducedMotion() || typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: "0px 0px -30% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen] as const;
}

/**
 * Working-to-done reveal: returns how many of n items have finished "working" since `start` (a timestamp, or null for "already done").
 * Item i finishes at first + i * step milliseconds.
 */
export function useStagger(start: number | null, n: number, first = 700, step = 380) {
  const [now, setNow] = useState(() => performance.now());
  const end = start === null ? 0 : start + first + (n - 1) * step;
  useEffect(() => {
    if (start === null || reducedMotion()) return;
    if (performance.now() >= end) return;
    const t = setInterval(() => { setNow(performance.now()); if (performance.now() >= end) clearInterval(t); }, 90);
    return () => clearInterval(t);
  }, [start, end]);
  if (start === null || reducedMotion()) return n;
  const el = now - start - first;
  return el < 0 ? 0 : Math.min(n, Math.floor(el / step) + 1);
}
