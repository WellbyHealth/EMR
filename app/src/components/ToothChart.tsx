"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { logAudit } from "@/lib/extras";
import { money } from "@/lib/format";
import {
  LOWER, PHASES, UPPER, chartFor, estimate, fillingCode, isAnterior, surfaceLetter, surfaceName, toothName,
  type DentalChart, type PlanItem, type Surface, type ToothState,
} from "@/lib/dental";
import type { Patient } from "@/lib/types";
import { TH } from "./Tone";

type Tool = "select" | "decay" | "filling" | "crown" | "missing" | "rct";
const TOOLS: [Tool, string][] = [["select", "Select"], ["decay", "Decay"], ["filling", "Filling"], ["crown", "Crown"], ["rct", "Root canal"], ["missing", "Missing"]];
const STATUS: Record<PlanItem["status"], [string, string]> = { proposed: ["Proposed", ""], accepted: ["Accepted", "peri"], scheduled: ["Scheduled", "teal"], done: ["Done", "ok"] };

// Five-surface diagram, 40 x 40: outer edge trapezoids and the occlusal (incisal) square in the middle.
const POLY = {
  top: "0,0 40,0 28,12 12,12", bottom: "0,40 12,28 28,28 40,40", left: "0,0 12,12 12,28 0,40", right: "40,0 40,40 28,28 28,12",
};
function sides(t: number): Record<"top" | "bottom" | "left" | "right", Surface> {
  const upper = t <= 16, onLeft = t <= 8 || t >= 25; // the patient's right is drawn on the left, as the dentist faces them
  return { top: upper ? "B" : "L", bottom: upper ? "L" : "B", left: onLeft ? "D" : "M", right: onLeft ? "M" : "D" };
}

/** Roots drawn from the crown's edge: molars two (lower) or three (upper), first upper premolar two, the rest one; canines longest. */
function roots(t: number, upper: boolean) {
  const k = upper ? (t <= 8 ? t : 17 - t) : (t >= 25 ? 33 - t : t - 16); // 1 = third molar .. 8 = central incisor
  const n = k <= 3 ? (upper ? 3 : 2) : upper && k === 5 ? 2 : 1;
  const L = k === 6 ? 28 : k <= 3 ? 22 : k >= 7 ? 22 : 24;
  const w = n === 1 ? (k >= 7 ? 12 : 15) : 34 / n - 1;
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const cx = n === 1 ? 20 : 3 + (34 * (i + 0.5)) / n;
    const y0 = upper ? 0 : 40, d = upper ? -1 : 1;
    out.push(`M${cx - w / 2} ${y0} C${cx - w / 2} ${y0 + d * L * 0.55} ${cx - 2.4} ${y0 + d * L} ${cx} ${y0 + d * L} C${cx + 2.4} ${y0 + d * L} ${cx + w / 2} ${y0 + d * L * 0.55} ${cx + w / 2} ${y0}Z`);
  }
  return out.join(" ");
}

function Tooth({ t, st, planned, on, onSurface }: { t: number; st?: ToothState; planned: boolean; on: boolean; onSurface: (s: Surface | null) => void }) {
  const whole = st?.whole ?? [];
  const missing = whole.includes("missing");
  const fill = (s: Surface) => (missing ? "dt-s" : st?.surfaces[s] === "decay" ? "dt-s decay" : st?.surfaces[s] === "filling" ? "dt-s filling" : "dt-s");
  const sd = sides(t);
  const upper = t <= 16;
  const label = `${t}, ${toothName(t)}${missing ? ", missing" : ""}${whole.includes("crown") ? ", crown" : ""}${whole.includes("rct") ? ", root canal" : ""}${Object.entries(st?.surfaces ?? {}).map(([s, k]) => `, ${surfaceName(s as Surface, t)} ${k}`).join("")}`;
  const num = <span className="dt-n">{t}</span>;
  return (
    <div className={`dt-t${on ? " on" : ""}${missing ? " miss" : ""}${planned ? " plan" : ""}`}>
      {upper && num}
      <svg viewBox={upper ? "-3 -31 46 74" : "-3 -3 46 74"} role="button" tabIndex={0} aria-label={label} aria-pressed={on}
        onClick={() => onSurface(null)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSurface(null); } }}>
        {whole.includes("implant") ? <path className="dt-screw" d={upper ? "M15 0 L16 -24 L24 -24 L25 0Z M14 -6 H26 M14.5 -12 H25.5 M15 -18 H25" : "M15 40 L16 64 L24 64 L25 40Z M14 46 H26 M14.5 52 H25.5 M15 58 H25"} />
          : <path className={`dt-root${missing ? " gone" : ""}`} d={roots(t, upper)} />}
        {whole.includes("rct") && <path className="dt-rct" d={upper ? "M20 -1 V-20" : "M20 41 V60"} />}
        {whole.includes("crown") && <rect className="dt-crown" x="-2.5" y="-2.5" width="45" height="45" rx="9" />}
        {(Object.keys(POLY) as (keyof typeof POLY)[]).map((k) => (
          <polygon key={k} className={fill(sd[k])} points={POLY[k]} onClick={(e) => { e.stopPropagation(); onSurface(sd[k]); }} />
        ))}
        <rect className={fill("O")} x="12" y="12" width="16" height="16" onClick={(e) => { e.stopPropagation(); onSurface("O"); }} />
        {whole.includes("sealant") && <circle className="dt-seal" cx="20" cy="20" r="3.2" />}
        {missing && <path className="dt-x" d="M4 4 L36 36 M36 4 L4 36" />}
      </svg>
      {!upper && num}
    </div>
  );
}

/** The Tooth chart tab on a dental patient's record: chart findings tooth by tooth, then the phased plan and the patient's share. */
export function ToothChart({ p }: { p: Patient }) {
  const { data, update, toast } = useStore();
  const c = chartFor(data, p);
  const [tool, setTool] = useState<Tool>("select");
  const [sel, setSel] = useState<number>(30);
  const plannedTeeth = new Set(c.plan.filter((x) => x.status !== "done" && x.tooth).map((x) => x.tooth!));

  function save(fn: (c: DentalChart) => void, what?: string) {
    update((d) => {
      d.dental = d.dental ?? {};
      const cur: DentalChart = structuredClone(d.dental[p.id] ?? c);
      fn(cur);
      d.dental[p.id] = cur;
      if (what) logAudit(d, "Charted on the tooth chart", `${p.name}, ${what}`);
    });
  }

  function onSurface(t: number, s: Surface | null) {
    setSel(t);
    if (tool === "select") return;
    save((cc) => {
      const st: ToothState = cc.teeth[t] ?? { surfaces: {} };
      st.whole = st.whole ?? [];
      if (tool === "decay" || tool === "filling") {
        const sf = s ?? "O";
        st.surfaces[sf] = st.surfaces[sf] === tool ? undefined : tool;
        if (!st.surfaces[sf]) delete st.surfaces[sf];
      } else {
        st.whole = st.whole.includes(tool) ? st.whole.filter((x) => x !== tool) : [...st.whole, tool];
      }
      cc.teeth[t] = st;
    }, `#${t} ${tool}${s && (tool === "decay" || tool === "filling") ? ` ${surfaceLetter(s, t)}` : ""}`);
  }

  const st = c.teeth[sel];
  const decay = (Object.entries(st?.surfaces ?? {}) as [Surface, string][]).filter(([, k]) => k === "decay").map(([s]) => s);
  const order: Surface[] = ["M", "O", "D", "B", "L"];
  const decayCode = decay.length ? fillingCode(sel, decay.length) : null;
  const decaySurf = order.filter((s) => decay.includes(s)).map((s) => surfaceLetter(s, sel)).join("");
  const alreadyPlanned = c.plan.some((x) => x.tooth === sel && x.code.startsWith("D23") && x.status !== "done");

  function addDecayToPlan() {
    if (!decayCode) return;
    save((cc) => { cc.plan.unshift({ id: `pl${Date.now().toString(36)}`, tooth: sel, surfaces: decaySurf, ...decayCode, cat: "basic", phase: 0, status: "proposed" }); }, `planned ${decayCode.code} on #${sel}`);
    toast(`${decayCode.code} on #${sel} added to Phase 1`);
  }

  const est = estimate(c, c.plan.filter((x) => x.status !== "done"));
  const tot = est.reduce((a, x) => ({ fee: a.fee + x.fee, ins: a.ins + x.ins, pt: a.pt + x.pt }), { fee: 0, ins: 0, pt: 0 });
  const remaining = Math.max(0, c.annualMax - c.used);
  const selfPay = c.annualMax === 0;

  return (
    <div className="stack s16">
      <div className="card dt-card">
        <div className="ch">
          <TH as="h2" tone="med" icon="tooth">Tooth chart</TH>
          <div className="seg dt-tools" role="toolbar" aria-label="Charting tool">
            {TOOLS.map(([k, l]) => <button key={k} aria-pressed={tool === k} className={tool === k ? "on" : ""} onClick={() => setTool(k)}>{l}</button>)}
          </div>
        </div>
        <div className="dt-body">
          <div className="dt-arches" aria-label="Tooth chart, universal numbering">
            <p className="dt-side"><span>Right</span><span>Upper</span><span>Left</span></p>
            <div className="dt-row">{UPPER.map((t) => <Tooth key={t} t={t} st={c.teeth[t]} planned={plannedTeeth.has(t)} on={sel === t} onSurface={(s) => onSurface(t, s)} />)}</div>
            <div className="dt-mid" aria-hidden="true" />
            <div className="dt-row">{LOWER.map((t) => <Tooth key={t} t={t} st={c.teeth[t]} planned={plannedTeeth.has(t)} on={sel === t} onSurface={(s) => onSurface(t, s)} />)}</div>
            <p className="dt-side"><span>Right</span><span>Lower</span><span>Left</span></p>
            <ul className="dt-key" aria-label="Legend">
              <li><i className="k-decay" />Decay</li><li><i className="k-fill" />Existing filling</li><li><i className="k-crown" />Crown</li>
              <li><i className="k-plan" />Planned</li><li><i className="k-miss" />Missing</li>
            </ul>
          </div>
          <div className="dt-tooth">
            <p className="dt-tn"><b>#{sel}</b> {toothName(sel)}</p>
            {st?.note && <p className="dt-note">{st.note}</p>}
            <ul className="dt-facts">
              {(st?.whole ?? []).map((w) => <li key={w}><span className={`pill ${w === "missing" ? "" : "peri"}`}>{w === "rct" ? "Root canal" : w === "implant" ? "Implant" : w[0].toUpperCase() + w.slice(1)}</span></li>)}
              {order.filter((s) => st?.surfaces[s]).map((s) => <li key={s}><span className={`pill ${st!.surfaces[s] === "decay" ? "bad" : ""}`}>{surfaceName(s, sel)}: {st!.surfaces[s] === "decay" ? "decay" : "filling"}</span></li>)}
              {!st && <li className="muted small">Nothing charted. Pick a tool above, then tap a surface.</li>}
            </ul>
            {st?.perio && <p className="small dt-perio"><span className="muted">Probing depths (mm)</span> {st.perio.map((n, i) => <b key={i} className={n >= 4 ? "hi" : ""}>{n}</b>)}</p>}
            {decayCode && !alreadyPlanned && (
              <div className="dt-suggest">
                <p className="small"><b>{decayCode.code}</b> {decayCode.label}, {decaySurf} · {money(decayCode.fee)}</p>
                <button className="btn sm" onClick={addDecayToPlan}>Add to plan</button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card dt-plan">
        <div className="ch">
          <TH as="h2" tone="bill" icon="dollar">Treatment plan</TH>
          <span className="muted small">{c.plan_name}{selfPay ? "" : ` · ${money(remaining)} of ${money(c.annualMax)} left this year`}</span>
        </div>
        {!selfPay && (
          <div className="dt-max" aria-label={`Annual maximum: ${money(c.used)} used, ${money(tot.ins)} on this plan, ${money(Math.max(0, remaining - tot.ins))} left after it`}>
            <span className="bar"><i style={{ width: `${(c.used / c.annualMax) * 100}%` }} /><i className="pl" style={{ width: `${(tot.ins / c.annualMax) * 100}%` }} /></span>
            <span className="small muted">{money(c.used)} used · {money(tot.ins)} on this plan{c.deductibleLeft ? ` · ${money(c.deductibleLeft)} deductible to go` : ""}</span>
          </div>
        )}
        <div className="tw"><table className="t dt-tbl">
          <thead><tr><th>Tooth</th><th>Procedure</th><th className="num">Fee</th><th className="num">Insurance</th><th className="num">Patient</th><th>Status</th></tr></thead>
          {PHASES.map((ph, i) => {
            const rows = est.filter((x) => x.phase === i);
            if (!rows.length) return null;
            const pt = rows.reduce((a, x) => a + x.pt, 0);
            return (
              <tbody key={ph}>
                <tr className="dt-ph"><th colSpan={4} scope="rowgroup">{ph}</th><th className="num">{money(pt)}</th><th>
                  {rows.some((x) => x.status === "proposed") && <button className="btn sm ghost" onClick={() => { save((cc) => cc.plan.forEach((x) => { if (x.phase === i && x.status === "proposed") x.status = "accepted"; }), `accepted ${ph}`); toast(`${ph.split(" · ")[0]} accepted`); }}>Accept</button>}
                </th></tr>
                {rows.map((x) => (
                  <tr key={x.id}>
                    <td>{x.tooth ? <button className="dt-link" onClick={() => setSel(x.tooth!)}>#{x.tooth}{x.surfaces ? ` ${x.surfaces}` : ""}</button> : <span className="muted">-</span>}</td>
                    <td><b>{x.code}</b> {x.label}</td>
                    <td className="num">{money(x.fee)}</td>
                    <td className="num">{money(x.ins)}</td>
                    <td className="num"><b>{money(x.pt)}</b></td>
                    <td><span className={`pill ${STATUS[x.status][1]}`}>{STATUS[x.status][0]}</span></td>
                  </tr>
                ))}
              </tbody>
            );
          })}
          <tfoot><tr><th colSpan={2}>Total</th><th className="num">{money(tot.fee)}</th><th className="num">{money(tot.ins)}</th><th className="num">{money(tot.pt)}</th><th /></tr></tfoot>
        </table></div>
        <div className="dt-foot">
          <p className="small muted">Estimate from {c.plan_name}{selfPay ? "" : ": cleanings 100%, fillings 80%, crowns 50%"}. {c.sentAt ? "Sent to the patient by text." : ""}</p>
          <button className="btn ink" onClick={() => { save((cc) => { cc.sentAt = new Date().toISOString(); }, "sent the treatment estimate"); toast(`Estimate texted to ${p.firstName}, with a link to accept and book`); }}>
            {c.sentAt ? "Send again" : "Text estimate to patient"}
          </button>
        </div>
      </div>
    </div>
  );
}
