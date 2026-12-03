"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/motion";

/** Voice bars: each bar follows its own sine at its own speed under a slow envelope, so it reads as speech, not a loop. */
export function Wave({ on, bars = 18 }: { on: boolean; bars?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const kids = Array.from(el.children) as HTMLElement[];
    if (!on || reducedMotion()) { kids.forEach((k, i) => (k.style.transform = `scaleY(${on ? 0.3 + 0.4 * Math.abs(Math.sin(i)) : 0.18})`)); return; }
    const seed = kids.map((_, i) => ({ f: 5 + ((i * 7) % 5) * 1.3, p: i * 1.7 }));
    let raf = 0;
    const tick = (t: number) => {
      const s = t / 1000, env = 0.55 + 0.45 * Math.sin(s * 1.3) * Math.sin(s * 0.7 + 1);
      kids.forEach((k, i) => (k.style.transform = `scaleY(${Math.max(0.12, env * (0.6 + 0.4 * Math.sin(s * seed[i].f + seed[i].p)))})`));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  return <span className="wave" ref={ref} aria-hidden="true">{Array.from({ length: bars }, (_, i) => <i key={i} />)}</span>;
}
