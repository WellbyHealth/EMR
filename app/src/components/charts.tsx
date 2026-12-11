"use client";

// Shared charts: one look for every chart in the app, on the brand palette (brand-tokens.css).
// Each chart answers one question, labels its own values (no hover needed), and carries a text summary for screen readers.

import { useEffect, useId, useState } from "react";
import { money } from "@/lib/format";
import { easeInOut, reducedMotion, useInView } from "@/lib/motion";

/** Categorical colors: the logo blue first, then the brand pastels. Values are always labeled in text, so color is never the only cue. */
export const SERIES = ["var(--ariya-blue)", "var(--ariya-pastel-lavender)", "var(--ariya-pastel-pink)", "var(--ariya-pastel-peach)", "var(--ariya-pastel-butter)", "var(--ariya-pastel-green)", "var(--ariya-pastel-blue)", "#B9BECD"];

type Row = { label: string; value: number; note?: string; color?: string; href?: string };

/** Ranked horizontal bars: "which is biggest?" Use instead of pie or donut charts. */
export function BarList({ rows, fmt = (v) => money(v), share = false, max }: { rows: Row[]; fmt?: (v: number) => string; share?: boolean; max?: number }) {
  const total = rows.reduce((s, r) => s + r.value, 0) || 1;
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  const [ref, seen] = useInView<HTMLUListElement>();
  return (
    <ul className={`barlist grow-in ${seen ? "in" : ""}`} ref={ref}>
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="bl-top">
            <span className="bl-l">{r.label}{r.note && <span className="tiny muted"> · {r.note}</span>}</span>
            <span className="bl-v">{fmt(r.value)}{share && <span className="muted"> · {Math.round((r.value / total) * 100)}%</span>}</span>
          </div>
          <div className="bl-track" aria-hidden="true"><i style={{ ["--i" as string]: i, width: `${Math.max(1.5, (r.value / top) * 100)}%`, background: r.color ?? (i === 0 ? SERIES[0] : "var(--ariya-pastel-blue)") }} /></div>
        </li>
      ))}
    </ul>
  );
}

/** Vertical columns over time, one or two series, with the latest or chosen column highlighted and labeled. */
export function Columns({ data, series, fmt = (v) => money(v), height = 150, label, highlight }: {
  data: { label: string; values: number[] }[]; series: { name: string; color: string }[]; fmt?: (v: number) => string; height?: number; label: string; highlight?: number;
}) {
  const max = Math.max(1, ...data.flatMap((d) => d.values));
  const hi = highlight ?? data.length - 1;
  const summary = `${label}. ` + data.map((d) => `${d.label}: ${d.values.map((v, i) => `${series[i].name} ${fmt(v)}`).join(", ")}`).join("; ");
  const [ref, seen] = useInView<HTMLElement>();
  return (
    <figure className={`cols grow-in ${seen ? "in" : ""}`} ref={ref} role="img" aria-label={summary}>
      {series.length > 1 && <figcaption className="legend">{series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</figcaption>}
      <div className="cols-plot" style={{ height }}>
        {data.map((d, i) => (
          <div key={d.label} className={`col ${i === hi ? "hi" : ""}`} title={d.values.map((v, j) => `${series[j].name}: ${fmt(v)}`).join(" · ")}>
            {series.length === 1 && <span className="col-v">{fmt(d.values[0])}</span>}
            <div className="col-bars">
              {d.values.map((v, j) => <i key={j} style={{ ["--i" as string]: i, height: `${Math.max(1.5, (v / max) * 100)}%`, background: series[j].color, opacity: series.length === 1 && i !== hi ? 0.55 : 1 }} />)}
            </div>
          </div>
        ))}
      </div>
      <div className="cols-x">{data.map((d, i) => <span key={d.label} className={i === hi ? "b" : undefined}>{d.label}</span>)}</div>
    </figure>
  );
}

/** One 100% bar split into parts: "how is this total made up?" (A/R aging, funnel stages). */
export function StackBar({ parts, fmt = (v) => money(v), label }: { parts: Row[]; fmt?: (v: number) => string; label: string }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const [ref, seen] = useInView<HTMLElement>();
  return (
    <figure className={`stack-bar grow-in ${seen ? "in" : ""}`} ref={ref} aria-label={`${label}: ${parts.map((p) => `${p.label} ${fmt(p.value)}`).join(", ")}`} role="img">
      <div className="sb-track">{parts.map((p, i) => p.value > 0 && <i key={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.color ?? SERIES[i] }} />)}</div>
      <figcaption className="sb-legend">
        {parts.map((p, i) => <span key={p.label}><i style={{ background: p.color ?? SERIES[i] }} /><span className="muted">{p.label}</span> <b>{fmt(p.value)}</b></span>)}
      </figcaption>
    </figure>
  );
}

/** Start → adds and subtracts → end, as floating bars: "where will cash be, and why?" */
export function Waterfall({ start, steps, endLabel, fmt = (v) => money(v) }: { start: Row; steps: Row[]; endLabel: string; fmt?: (v: number) => string }) {
  let run = start.value;
  const pts = [{ label: start.label, from: 0, to: start.value, kind: "total" as const }];
  for (const s of steps) { pts.push({ label: s.label, from: run, to: run + s.value, kind: s.value >= 0 ? "wf-up" : "wf-down" } as never); run += s.value; }
  pts.push({ label: endLabel, from: 0, to: run, kind: "total" });
  const max = Math.max(1, ...pts.flatMap((p) => [p.from, p.to]));
  const [ref, seen] = useInView<HTMLUListElement>();
  return (
    <ul className={`wf grow-in ${seen ? "in" : ""}`} ref={ref}>
      {pts.map((p, n) => {
        const lo = Math.min(p.from, p.to), hi = Math.max(p.from, p.to);
        const delta = p.to - p.from;
        return (
          <li key={p.label} className={`wf-${p.kind}`.replace("wf-wf-", "wf-")}>
            <span className="wf-l">{p.label}</span>
            <span className="wf-track" aria-hidden="true"><i style={{ ["--i" as string]: n, left: `${(lo / max) * 100}%`, width: `${Math.max(0.8, ((hi - lo) / max) * 100)}%` }} /></span>
            <span className="wf-v">{p.kind === "total" ? fmt(p.to) : `${delta >= 0 ? "+" : "−"}${fmt(Math.abs(delta))}`}</span>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- line chart: the one trend chart, drawn in brand blue ---------- */

const W = 1000, X0 = 24, X1 = 976;

function smooth(pts: [number, number][]) {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * A trend over time: "is it going up?" One blue line with a hatched area and a neutral comparison line.
 * Draws once from left to right (2.4s) when it scrolls into view, with a glowing pen head on the tip.
 */
export function LineChart({ data, name, compare, fmt = (v) => money(v), label, height = 260, ticks = 6 }: {
  data: { label: string; v: number }[]; name: string; compare?: { name: string; values: number[] }; fmt?: (v: number) => string; label: string; height?: number; ticks?: number;
}) {
  const [ref, seen] = useInView<HTMLElement>();
  const uid = useId().replace(/:/g, "");
  const H = 300, TOP = 26, BASE = 268;
  const all = [...data.map((d) => d.v), ...(compare?.values ?? [])];
  const max = Math.max(1, ...all) * 1.08;
  const x = (i: number) => X0 + (i / Math.max(1, data.length - 1)) * (X1 - X0);
  const y = (v: number) => BASE - (v / max) * (BASE - TOP);
  const pts = data.map((d, i) => [x(i), y(d.v)] as [number, number]);
  const line = smooth(pts);
  const area = `${line} L${X1},${BASE} L${X0},${BASE} Z`;
  const cmp = compare ? smooth(compare.values.map((v, i) => [x(i), y(v)] as [number, number])) : "";
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (reducedMotion()) { setP(1); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / 2400); setP(easeInOut(k)); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen]);
  // pen head position along the line
  const fx = X0 + p * (X1 - X0);
  const seg = Math.min(data.length - 2, Math.max(0, Math.floor(p * (data.length - 1))));
  const local = p * (data.length - 1) - seg;
  const fy = data.length > 1 ? pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * local : BASE;
  const last = data[data.length - 1];
  const every = Math.max(1, Math.round(data.length / ticks));
  const summary = `${label}. ${name} went from ${fmt(data[0]?.v ?? 0)} to ${fmt(last?.v ?? 0)}${compare ? `; ${compare.name} ${fmt(compare.values[compare.values.length - 1] ?? 0)}` : ""}.`;
  const grid = [0.25, 0.5, 0.75, 1].map((f) => BASE - f * (BASE - TOP) / 1.08);
  return (
    <figure className="line-chart" ref={ref} role="img" aria-label={summary} style={{ ["--lc-h" as string]: `${height}px` }}>
      <figcaption className="legend lc-legend"><span><b className="lc-key" />{name}</span>{compare && <span><b className="lc-key cmp" />{compare.name}</span>}</figcaption>
      <div className="lc-plot">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={`g${uid}`} gradientUnits="userSpaceOnUse" x1={X0} x2={X1} y1="0" y2="0">
            <stop offset="0" stopColor="#334DC0" /><stop offset=".55" stopColor="#5B7BF0" /><stop offset="1" stopColor="#9DB4FA" />
          </linearGradient>
          <linearGradient id={`f${uid}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity=".1" /></linearGradient>
          <mask id={`m${uid}`}><rect x="0" y={TOP} width={W} height={BASE - TOP} fill={`url(#f${uid})`} /></mask>
          <clipPath id={`c${uid}`}><path d={area} /></clipPath>
          <clipPath id={`r${uid}`}><rect x="-40" y="-40" width={Math.max(0, fx + 40)} height={H + 80} /></clipPath>
        </defs>
        {grid.map((g) => <line key={g} x1={X0} x2={X1} y1={g} y2={g} className="lc-grid" />)}
        <line x1={X0} x2={X1} y1={BASE} y2={BASE} className="lc-axis" />
        <g clipPath={`url(#r${uid})`}>
          <g clipPath={`url(#c${uid})`} mask={`url(#m${uid})`} opacity=".16">
            <rect x={X0} y={TOP} width={X1 - X0} height={BASE - TOP} fill={`url(#g${uid})`} />
          </g>
          {cmp && <path d={cmp} className="lc-cmp" />}
          <path d={line} fill="none" stroke={`url(#g${uid})`} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      {p > 0.002 && p < 0.999 && <span className="lc-pen" style={{ left: `${(fx / W) * 100}%`, top: `${(fy / H) * 100}%` }} />}
      {p >= 0.999 && last && <span className="lc-dot" style={{ left: `${(pts[pts.length - 1][0] / W) * 100}%`, top: `${(pts[pts.length - 1][1] / H) * 100}%` }} />}
      {p >= 0.999 && last && <span className="lc-last" style={{ right: 0, top: `calc(${(pts[pts.length - 1][1] / H) * 100}% - 34px)` }}>{fmt(last.v)}</span>}
      </div>
      <div className="lc-x">{xTicks(data.length, every).map((i, k, all) => <span key={data[i].label} className={k % 2 && k !== all.length - 1 ? "lc-alt" : undefined} style={{ left: `${(x(i) / W) * 100}%` }}>{data[i].label}</span>)}</div>
    </figure>
  );
}

/** Axis ticks every `every` points plus the last one, dropping the tick before the last when the two would collide. */
function xTicks(n: number, every: number): number[] {
  if (n < 1) return [];
  const t: number[] = [];
  for (let i = 0; i < n - 1; i += every) t.push(i);
  if (t.length > 1 && n - 1 - t[t.length - 1] < every * 0.75) t.pop();
  t.push(n - 1);
  return t;
}

/* ---------- small charts for tiles, tables and cards ---------- */

/** Seeded readings that drift toward `now`: sample history for a trend line. Same seed, same line. */
export function trendTo(seed: string, now: number, spread: number, n = 8, decimals = 0, drift = 0.35): number[] {
  let a = 1779033703;
  for (const ch of seed) a = (Math.imul(a, 31) + ch.charCodeAt(0)) | 0;
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const start = now + (r() - drift) * spread * 2;
  const out: number[] = [];
  for (let i = 0; i < n - 1; i++) out.push(Number((start + ((now - start) * i) / (n - 1) + (r() - 0.5) * spread * 0.35).toFixed(decimals)));
  return [...out, now];
}

/**
 * A small trend line with a soft area and a dot on the latest value. Decorative: the value it ends on is in the text next to it.
 * tone: brand (blue), ok, warn or bad.
 */
export function Sparkline({ pts, tone = "brand", w = 96, h = 28, area = true, goal, className }: { pts: number[]; tone?: "brand" | "ok" | "warn" | "bad" | "mute"; w?: number; h?: number; area?: boolean; goal?: number; className?: string }) {
  const uid = useId().replace(/:/g, "");
  if (pts.length < 2) return null;
  const pad = 3;
  const all = goal !== undefined ? [...pts, goal] : pts;
  const lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1;
  const X = (i: number) => pad + (i * (w - pad * 2)) / (pts.length - 1);
  const Y = (v: number) => h - pad - ((v - lo) / span) * (h - pad * 2);
  const xy = pts.map((v, i) => [X(i), Y(v)] as [number, number]);
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [lx, ly] = xy[xy.length - 1];
  return (
    <svg className={`spk t-${tone} ${className ?? ""}`} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {area && <><defs><linearGradient id={`sa${uid}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" className="spk-a0" /><stop offset="1" className="spk-a1" /></linearGradient></defs>
        <path d={`${d} L${lx.toFixed(1)} ${h} L${pad} ${h} Z`} fill={`url(#sa${uid})`} stroke="none" /></>}
      {goal !== undefined && <line className="spk-goal" x1={pad} x2={w - pad} y1={Y(goal)} y2={Y(goal)} />}
      <path className="spk-l" d={d} fill="none" />
      <circle className="spk-d" cx={lx} cy={ly} r="2.75" />
    </svg>
  );
}

/** Small columns for a tile: the last bar is today's, the rest are muted. */
export function SparkBars({ pts, w = 96, h = 28, tone = "brand" }: { pts: number[]; w?: number; h?: number; tone?: "brand" | "ok" | "warn" | "bad" }) {
  const max = Math.max(1, ...pts), gap = 2, bw = (w - gap * (pts.length - 1)) / pts.length;
  return (
    <svg className={`spk-bars t-${tone}`} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {pts.map((v, i) => { const bh = Math.max(2, (v / max) * h); return <rect key={i} x={i * (bw + gap)} y={h - bh} width={bw} height={bh} rx={Math.min(2, bw / 2)} className={i === pts.length - 1 ? "on" : undefined} />; })}
    </svg>
  );
}

/**
 * Labeled readings over time with an optional goal band: "is it getting to goal?" (A1c, blood pressure).
 * Every point carries its value, so it reads without hovering.
 */
export function PointsChart({ data, fmt = (v) => String(v), goal, goalLabel, label, height = 120, lowerIsBetter = true }: {
  data: { label: string; v: number; text?: string }[]; fmt?: (v: number) => string; goal?: number; goalLabel?: string; label: string; height?: number; lowerIsBetter?: boolean;
}) {
  const Wd = 400, H = 100, T = 16, B = 88, L = 34, R = 366;
  const vals = data.map((d) => d.v), all = goal !== undefined ? [...vals, goal] : vals;
  const lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo || 1) * 0.18;
  const y = (v: number) => B - ((v - (lo - pad)) / (hi - lo + pad * 2)) * (B - T);
  const x = (i: number) => L + (i / Math.max(1, data.length - 1)) * (R - L);
  const d = data.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
  const off = (v: number) => goal !== undefined && (lowerIsBetter ? v > goal : v < goal);
  const summary = `${label}. ${data.map((p) => `${p.label}: ${p.text ?? fmt(p.v)}`).join(", ")}${goal !== undefined ? `. Goal ${goalLabel ?? fmt(goal)}` : ""}.`;
  return (
    <figure className="pts-chart" role="img" aria-label={summary} style={{ ["--pc-h" as string]: `${height}px` }}>
      <div className="pc-plot">
        <svg viewBox={`0 0 ${Wd} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          {goal !== undefined && <rect className="pc-band" x={L} width={R - L} y={lowerIsBetter ? y(goal) : T - 8} height={lowerIsBetter ? B + 8 - y(goal) : y(goal) - T + 8} />}
          {goal !== undefined && <line className="pc-goal" x1={L} x2={R} y1={y(goal)} y2={y(goal)} />}
          <path className="pc-line" d={d} fill="none" pathLength={1} />
        </svg>
        {data.map((p, i) => (
          <span key={p.label + i} className={`pc-pt ${off(p.v) ? "off" : "on"} ${i === data.length - 1 ? "last" : ""}`} style={{ left: `${(x(i) / Wd) * 100}%`, top: `${(y(p.v) / H) * 100}%`, ["--i" as string]: i }}>
            <b>{p.text ?? fmt(p.v)}</b>
          </span>
        ))}
      </div>
      <div className="pc-x">{data.map((p, i) => <span key={p.label + i} style={{ left: `${(x(i) / Wd) * 100}%` }}>{p.label}</span>)}</div>
    </figure>
  );
}
