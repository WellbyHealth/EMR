"use client";
import { useEffect, useState } from "react";
import type { CodeCheck } from "@/lib/coding";

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

/**
 * Checks the note's codes against CMS's 2027 files and shows what a payer's claim editor would flag, with a fix
 * for each, plus the Medicare fee for the lines. Used on orthopedic and spine visits and cases.
 */
export default function CodeCheckPanel({ codes, setting, dos, priorSurgery, locked, onSwap }: {
  codes: string[];
  setting: "office" | "asc";
  dos?: string;
  priorSurgery?: { code: string; date: string };
  locked: boolean;
  onSwap: (from: string, to: string) => void;
}) {
  const [res, setRes] = useState<CodeCheck | null>(null);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify({ codes, setting, dos, priorSurgery });

  useEffect(() => {
    if (!codes.length) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch("/api/coding/check", { method: "POST", headers: { "content-type": "application/json" }, body: key, signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((j: CodeCheck) => { setRes(j); setFailed(false); })
        .catch((e) => { if (e?.name !== "AbortError") setFailed(true); });
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [key, codes.length]);

  if (!codes.length) return null;
  if (failed) return <p className="tiny muted">Code check is unavailable right now.</p>;
  if (!res) return <p className="tiny muted">Checking codes against CMS 2027 rules…</p>;
  const errors = res.issues.filter((i) => i.level === "error").length;
  const warns = res.issues.filter((i) => i.level === "warn").length;

  return (
    <div className="cc stack s8" aria-live="polite">
      <h4 className="th row sb" style={{ marginTop: 8 }}>
        <span>Code check</span>
        <span className={`pill ${errors ? "bad" : warns ? "warn" : "ok"}`}>{errors ? `${errors} would deny` : warns ? `${warns} to review` : "Clean"}</span>
      </h4>
      {res.issues.length === 0 && <p className="tiny muted">No problems found in the diagnosis codes, unit limits, modifiers or global periods.</p>}
      <ul className="cc-list">
        {res.issues.map((i, n) => (
          <li key={`${i.code}-${n}`} className={`cc-${i.level}`}>
            <span className="small"><b className="mono">{i.code}</b> {i.text}</span>
            {i.fix && <span className="tiny muted">{i.fix}</span>}
            {!locked && i.options && i.options.length > 0 && (
              <span className="row wrap" style={{ gap: 6, marginTop: 4 }}>
                {i.options.slice(0, 4).map((o) => <button key={o.code} type="button" className="btn sm" title={o.label} onClick={() => onSwap(i.code, o.code)}>Use {o.code}</button>)}
              </span>
            )}
          </li>
        ))}
      </ul>
      {res.lines.length > 0 && (
        <>
          <h4 className="th" style={{ marginTop: 4 }}>Medicare physician fee, {setting === "asc" ? "facility" : "office"} rate</h4>
          <div className="list small">
            {res.lines.map((l, n) => (
              <div key={`${l.code}-${n}`} className="row sb">
                <span><span className="mono">{l.code}</span> <span className="muted">{l.label}{l.note ? ` · ${l.note}` : ""}</span></span>
                <span>{l.amount ? money(l.amount) : "–"}</span>
              </div>
            ))}
            <div className="row sb"><b>Total</b><b>{money(res.physician)}</b></div>
            {res.facility !== undefined && <div className="row sb"><span>ASC facility payment</span><b>{money(res.facility)}</b></div>}
          </div>
        </>
      )}
      <p className="tiny muted">From CMS 2027 files: {res.sources.join("; ")}.</p>
    </div>
  );
}
