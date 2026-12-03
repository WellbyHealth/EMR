"use client";

// Shared charts: one look for every chart in the app, on the brand palette (brand-tokens.css).
// Each chart answers one question, labels its own values (no hover needed), and carries a text summary for screen readers.

import { money } from "@/lib/format";

/** Categorical colors: the logo blue first, then the brand pastels. Values are always labeled in text, so color is never the only cue. */
export const SERIES = ["var(--ariya-blue)", "var(--ariya-pastel-lavender)", "var(--ariya-pastel-pink)", "var(--ariya-pastel-peach)", "var(--ariya-pastel-butter)", "var(--ariya-pastel-green)", "var(--ariya-pastel-blue)", "#B9BECD"];

type Row = { label: string; value: number; note?: string; color?: string; href?: string };

/** Ranked horizontal bars: "which is biggest?" Use instead of pie or donut charts. */
export function BarList({ rows, fmt = (v) => money(v), share = false, max }: { rows: Row[]; fmt?: (v: number) => string; share?: boolean; max?: number }) {
  const total = rows.reduce((s, r) => s + r.value, 0) || 1;
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="barlist">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="bl-top">
            <span className="bl-l">{r.label}{r.note && <span className="tiny muted"> · {r.note}</span>}</span>
            <span className="bl-v">{fmt(r.value)}{share && <span className="muted"> · {Math.round((r.value / total) * 100)}%</span>}</span>
          </div>
          <div className="bl-track" aria-hidden="true"><i style={{ width: `${Math.max(1.5, (r.value / top) * 100)}%`, background: r.color ?? (i === 0 ? SERIES[0] : "var(--ariya-pastel-blue)") }} /></div>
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
  return (
    <figure className="cols" role="img" aria-label={summary}>
      {series.length > 1 && <figcaption className="legend">{series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</figcaption>}
      <div className="cols-plot" style={{ height }}>
        {data.map((d, i) => (
          <div key={d.label} className={`col ${i === hi ? "hi" : ""}`} title={d.values.map((v, j) => `${series[j].name}: ${fmt(v)}`).join(" · ")}>
            {series.length === 1 && <span className="col-v">{fmt(d.values[0])}</span>}
            <div className="col-bars">
              {d.values.map((v, j) => <i key={j} style={{ height: `${Math.max(1.5, (v / max) * 100)}%`, background: series[j].color, opacity: series.length === 1 && i !== hi ? 0.55 : 1 }} />)}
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
  return (
    <figure className="stack-bar" aria-label={`${label}: ${parts.map((p) => `${p.label} ${fmt(p.value)}`).join(", ")}`} role="img">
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
  return (
    <ul className="wf">
      {pts.map((p) => {
        const lo = Math.min(p.from, p.to), hi = Math.max(p.from, p.to);
        const delta = p.to - p.from;
        return (
          <li key={p.label} className={`wf-${p.kind}`.replace("wf-wf-", "wf-")}>
            <span className="wf-l">{p.label}</span>
            <span className="wf-track" aria-hidden="true"><i style={{ left: `${(lo / max) * 100}%`, width: `${Math.max(0.8, ((hi - lo) / max) * 100)}%` }} /></span>
            <span className="wf-v">{p.kind === "total" ? fmt(p.to) : `${delta >= 0 ? "+" : "−"}${fmt(Math.abs(delta))}`}</span>
          </li>
        );
      })}
    </ul>
  );
}
