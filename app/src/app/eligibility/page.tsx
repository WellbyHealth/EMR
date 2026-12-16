"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { shortLink } from "@/lib/links";
import { ago, date, money, time, uid } from "@/lib/format";
import { as271, collectShare, collectState, eligState, fixFlag, openFlags, recheckAll, STATE_LABEL, STATE_TONE, type EligCheck, type EligFlagCode, type EligState } from "@/lib/eligibility";
import type { PracticeData } from "@/lib/types";
import { AiChip, Avatar, Drawer, EmptyState, Kpi, PageHead } from "@/components/ui";
import { PayerMark } from "@/components/PayerMark";
import { Icon } from "@/components/Icon";
import { nsaOutlook } from "@/lib/idr";

const RANK: Record<EligState, number> = { blocked: 0, action: 1, clear: 2 };

export default function Eligibility() {
  const { data, update, toast, setSpecialty } = useStore();
  const q = useQuery("e");
  const [sel, setSel] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "work" | EligState>("all");
  useEffect(() => { if (q) setSel(q); }, [q]);

  if (data.kind !== "insurance") {
    return (
      <div className="page stack s16">
        <PageHead title="Eligibility" />
        <div className="card">
          <EmptyState icon="shield" title="Eligibility checks are for practices that bill insurance" hint="Switch to a sample surgery center to see every case checked with the payer before the patient arrives."
            action={<button className="btn ink" onClick={() => setSpecialty("surgery-center")}>Switch to a sample surgery center</button>} />
        </div>
      </div>
    );
  }

  const checks = data.eligibility ?? [];
  const pt = (id: string) => data.patients.find((p) => p.id === id)!;
  const blocked = checks.filter((c) => eligState(c) === "blocked");
  const action = checks.filter((c) => eligState(c) === "action");
  const clear = checks.filter((c) => eligState(c) === "clear");
  const fixed = checks.flatMap((c) => c.flags.filter((f) => f.fixedAt && f.severity === "block").map(() => c));
  const atRisk = blocked.reduce((s, c) => s + c.billed, 0);
  const saved = fixed.reduce((s, c) => s + c.billed, 0);
  const toCollect = checks.filter((c) => collectState(c) === "due" || collectState(c) === "requested").reduce((s, c) => s + c.estimate.patient, 0);
  const collected = checks.reduce((s, c) => s + (c.collect?.paid ?? 0), 0);
  const owing = checks.filter((c) => c.estimate.patient > 0);
  const rows = checks
    .filter((c) => filter === "all" || (filter === "work" ? eligState(c) !== "clear" : eligState(c) === filter))
    .sort((a, b) => (filter === "all" ? a.start.localeCompare(b.start) : RANK[eligState(a)] - RANK[eligState(b)] || a.start.localeCompare(b.start)));
  const c = checks.find((x) => x.id === sel) ?? null;
  const surgical = !!(data.asc || data.payouts);
  const last = checks.map((x) => x.checkedAt).sort().pop();

  function fixAll() {
    let n = 0;
    update((d) => {
      d.eligibility?.forEach((x) => {
        // Fix the safe ones in bulk; a new payer can surface a new flag (an auth), which the loop picks up too.
        for (let k = 0; k < 3; k++) openFlags(x).forEach((f) => { if (f.code === "estimate" ? collectShare(d, x.id, "text") : fixFlag(d, x.id, f.code)) n++; });
      });
    });
    toast(`${n} fix${n === 1 ? "" : "es"} applied (simulated)`);
  }
  function recheck() {
    update((d) => recheckAll(d));
    toast(`${checks.length} visits re-checked with the payers (simulated 270/271)`);
  }

  return (
    <div className="page">
      <PageHead title="Eligibility and benefits" sub={`Every ${surgical ? "case and visit" : "visit"} in the next 7 days is checked with the payer before the patient arrives: coverage, the right plan, member ID, deductible, prior auth and what the patient will owe. Problems get fixed before the claim, not after the denial.`}>
        <button className="btn" onClick={recheck}>Re-check all now</button>
        <button className="btn cta" onClick={fixAll} disabled={!blocked.length && !action.length}>Apply all fixes ({blocked.length + action.length})</button>
      </PageHead>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Kpi label="Checked, next 7 days" value={String(checks.length)} delta={last ? `Last run ${ago(last)}` : "Runs 7 days, 72 hours and the morning before"} icon="shield" />
        <Kpi label="Clear to go" value={checks.length ? `${Math.round((clear.length / checks.length) * 100)}%` : "-"} delta={`${clear.length} of ${checks.length} visits`} up />
        <Kpi label="Would have been denied" value={money(atRisk)} delta={blocked.length ? `${blocked.length} visit${blocked.length === 1 ? "" : "s"} to fix first` : saved ? `${money(saved)} saved by fixes` : "Nothing at risk"} tone={blocked.length ? "bad" : undefined} />
        <Kpi label="Patient share collected up front" value={money(collected)} delta={`${money(toCollect)} still to collect · copays, deductible and coinsurance`} up={collected > 0} />
      </div>
      <div className="wq" aria-label="Work queue">
        <span className="wq-h">Fix before the visit</span>
        <button className={`wq-i ${blocked.length ? "hot" : ""}`} disabled={!blocked.length} onClick={() => setFilter("blocked")}>
          <span className="wq-n">{blocked.length}</span>
          <span><span className="b">Will deny as booked</span><span className="tiny muted" style={{ display: "block" }}>{blocked.length ? "Wrong plan, member ID, auth or payer order" : "All clear"}</span></span>
        </button>
        <button className="wq-i" disabled={!action.length} onClick={() => setFilter("action")}>
          <span className="wq-n">{action.length}</span>
          <span><span className="b">Patient estimates</span><span className="tiny muted" style={{ display: "block" }}>{action.length ? `${money(toCollect)} to send` : "All sent"}</span></span>
        </button>
        <button className="wq-i" disabled={!clear.length} onClick={() => setFilter("clear")}>
          <span className="wq-n">{clear.length}</span>
          <span><span className="b">Clear</span><span className="tiny muted" style={{ display: "block" }}>Active, right payer, auth on file</span></span>
        </button>
      </div>
      <div className="row sb wrap" style={{ marginBottom: 10 }}>
        <div className="seg wrapping" aria-label="Show checks">
          {([["all", "All"], ["work", "Needs work"], ["blocked", "Will deny"], ["action", "Needs action"], ["clear", "Clear"]] as const).map(([k, l]) => (
            <button key={k} className={filter === k ? "on" : ""} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
        <span className="tiny muted">Sample data. Checks are simulated until a clearinghouse is connected (<Link href="/settings">Integrations</Link>).</span>
      </div>
      <div className="card pad0">
        <div className="tw">
          <table className="t dense resp">
            <thead><tr><th>When</th><th>Patient</th><th>{surgical ? "Case or visit" : "Visit"}</th><th>Payer</th><th>Status</th><th>What Arrow found</th><th className="right">Patient owes</th></tr></thead>
            <tbody>
              {rows.map((x) => {
                const st = eligState(x);
                const f = openFlags(x)[0];
                const done = x.flags.filter((y) => y.fixedAt).pop();
                return (
                  <tr key={x.id} className="click" onClick={() => setSel(x.id)}>
                    <td className="nowrap">{date(x.start, { weekday: "short", month: "short", day: "numeric" })} <span className="muted">{time(x.start)}</span></td>
                    <td className="b">{pt(x.patientId).name}</td>
                    <td>{x.service}{x.cpt[0] ? <span className="tiny muted mono"> · {x.cpt.join(", ")}</span> : null}</td>
                    <td><PayerMark payer={x.payer} />{surgical && x.network === "out" && !x.cpt.every((k) => /^99/.test(k)) && (() => { const o = nsaOutlook(x); return o.pct ? <div className="tiny muted">IDR likely, {o.pct}%</div> : null; })()}</td>
                    <td><span className={`pill ${STATE_TONE[st]}`}>{STATE_LABEL[st]}</span></td>
                    <td className="small">{f ? <span className={f.severity === "block" ? "down" : ""}>{f.title}</span> : done ? <span className="ai-line">{done.fixedText}</span> : <span className="muted">Active{x.auth === "on-file" ? `, auth ${x.authNo}` : ""}{x.copay ? `, ${money(x.copay)} copay` : ""}</span>}</td>
                    <td className="right nowrap">{money(x.estimate.patient)} {collectState(x) === "paid" ? <span className="pill ok">Paid</span> : collectState(x) === "requested" ? <span className="pill">Link sent</span> : null}</td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={7} className="empty">{checks.length ? "Nothing here. Every visit is clear." : "No insured visits in the next 7 days."}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {c && <CheckDrawer c={c} onClose={() => setSel(null)} />}
    </div>
  );
}

function Meter({ label, total, met }: { label: string; total: number; met: number }) {
  const pct = total ? Math.min(100, Math.round((met / total) * 100)) : 100;
  return (
    <div>
      <div className="row sb small"><span className="muted">{label}</span><span>{money(Math.min(met, total))} of {money(total)} met</span></div>
      <div className="bar" role="img" aria-label={`${label}: ${pct}% met`}><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

function CheckDrawer({ c, onClose }: { c: EligCheck; onClose: () => void }) {
  const { data, specialty, update, toast } = useStore();
  const p = data.patients.find((x) => x.id === c.patientId)!;
  const [raw, setRaw] = useState(false);
  const st = eligState(c);
  /** The text the patient gets: their share and a pay link, or the self-pay price when the plan pays nothing. */
  function textPatient(d: PracticeData, oon: boolean) {
    const x = d.eligibility!.find((y) => y.id === c.id)!;
    const link = shortLink("pay", p.id, specialty);
    const body = oon
      ? `Hi ${p.firstName}, your plan doesn't cover ${d.practice} out of network. Your self-pay price for ${x.service.toLowerCase()} is ${money(x.billed)}. Review and sign here: ${link}`
      : `Hi ${p.firstName}, we checked your coverage for ${date(x.start, { month: "short", day: "numeric" })}. Your plan pays about ${money(x.estimate.plan)} and your share is ${money(x.estimate.patient)}${x.copay && x.estimate.patient === x.copay ? " (your copay)" : ""}. Pay now or set up a plan here: ${link}`;
    d.threads.unshift({ id: uid("th"), patientId: p.id, subject: oon ? "Your surgery estimate" : "Your estimate", unread: false, status: "open", assignee: "Billing", priority: "normal", messages: [{ id: uid("m"), dir: "out", channel: "sms", author: "Billing", body, at: new Date().toISOString() }] });
  }
  function fix(code: EligFlagCode) {
    let text = "";
    update((d) => {
      if (code === "estimate") { text = collectShare(d, c.id, "text"); textPatient(d, false); return; }
      text = fixFlag(d, c.id, code);
      if (code === "oon") textPatient(d, true);
    });
    toast(text || "Done");
  }
  function collect(how: "text" | "card") {
    let text = "";
    update((d) => { text = collectShare(d, c.id, how); if (how === "text") textPatient(d, false); });
    toast(text ? `${text} (simulated)` : "Already paid");
  }
  return (
    <Drawer title="Eligibility and benefits" onClose={onClose}>
      <div className="stack s16">
        <div className="row"><Avatar name={p.name} patient={p} /><div><Link href={`/patients/${p.id}`} className="b">{p.name}</Link><div className="tiny muted">{c.service} · {date(c.start, { weekday: "short", month: "short", day: "numeric" })}, {time(c.start)}</div></div><span className={`pill ${STATE_TONE[st]}`} style={{ marginLeft: "auto" }}>{STATE_LABEL[st]}</span></div>
        {c.flags.map((f) => (
          <div key={f.code} className="stack s8" style={{ padding: 14, borderRadius: 14, background: f.fixedAt ? "var(--sand)" : f.severity === "block" ? "var(--bad2)" : "var(--peri3)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}><span className="b small">{f.fixedAt ? <><Icon name="check" size={13} /> {f.title}</> : f.title}</span>{!f.fixedAt && <AiChip label="Arrow" />}</div>
            {f.fixedAt ? <div className="small">{f.fixedText}</div> : <>
              <div className="small">{f.detail}</div>
              <div className="tiny muted">Prevents: {f.prevents}</div>
              <div><button className={`btn sm ${f.severity === "block" ? "cta" : "ink"}`} onClick={() => fix(f.code)}>{f.fix}</button></div>
            </>}
          </div>
        ))}
        <div className="list small">
          <div className="row sb"><span className="muted">Payer</span><PayerMark payer={c.payer} size={12} /></div>
          <div className="row sb"><span className="muted">Plan</span><span>{c.plan}</span></div>
          <div className="row sb"><span className="muted">Member ID</span><span className="mono">{c.memberId}{c.group ? ` · ${c.group}` : ""}</span></div>
          <div className="row sb"><span className="muted">Coverage</span><span className={c.coverage === "active" ? "" : "down"}>{c.coverage === "active" ? `Active since ${date(c.planStart, { month: "short", day: "numeric", year: "numeric" })}` : "Not active for this date"}</span></div>
          <div className="row sb"><span className="muted">Network</span><span>{c.network === "in" ? "In network" : "Out of network"}</span></div>
          <div className="row sb"><span className="muted">Prior auth</span><span>{c.auth === "not-required" ? "Not required" : c.auth === "on-file" ? `On file, ${c.authNo}` : <span className="down">Required, not on file</span>}</span></div>
          {c.copay > 0 && <div className="row sb"><span className="muted">Copay</span><span>{money(c.copay)}</span></div>}
          {c.coinsurance > 0 && <div className="row sb"><span className="muted">Coinsurance</span><span>{Math.round(c.coinsurance * 100)}%</span></div>}
        </div>
        {(data.asc || data.payouts) && c.network === "out" && !c.cpt.every((k) => /^99/.test(k)) && (() => {
          const o = nsaOutlook(c);
          return (
            <div className="stack s8" style={{ padding: 14, borderRadius: 14, background: "var(--sand)" }}>
              <div className="row sb"><span className="b small">If the plan underpays: IDR {o.pct ? `likely, about ${o.pct}%` : "not available"}</span><span className="tiny muted">Estimate</span></div>
              <div className="list small">{o.reasons.map((r, i) => <div key={i}>{r.ok ? <Icon name="check" size={12} /> : <Icon name="alert" size={12} />} {r.text}</div>)}</div>
              {o.pct > 0 && <span className="tiny muted">Arrow starts the 30-business-day clock when the EOB posts. <Link href="/idr">Open IDR</Link></span>}
            </div>
          );
        })()}
        {(c.deductible.total > 0 || c.oop.total > 0) && <div className="stack s8">
          {c.deductible.total > 0 && <Meter label="Deductible" total={c.deductible.total} met={c.deductible.met} />}
          {c.oop.total > 0 ? <Meter label="Out-of-pocket max" total={c.oop.total} met={c.oop.met} /> : null}
        </div>}
        {c.estimate.patient > 0 && (
          <div className="stack s8" style={{ padding: 14, borderRadius: 14, background: "var(--sand)" }}>
            <div className="row sb"><span className="b small">{c.copay && c.estimate.patient === c.copay ? "Copay" : "Patient's share"}: {money(c.estimate.patient)}</span>
              {collectState(c) === "paid" ? <span className="pill ok">Paid {c.collect?.method ? `by ${c.collect.method.toLowerCase()}` : ""}</span> : collectState(c) === "requested" ? <span className="pill">Pay link sent {date(c.collect!.requestedAt!)}</span> : <span className="pill warn">Not collected</span>}</div>
            {collectState(c) !== "paid" && <>
              <span className="tiny muted">From the payer&apos;s reply: {c.copay ? `${money(c.copay)} copay` : ""}{c.copay && c.coinsurance ? ", " : ""}{c.coinsurance ? `${Math.round(c.coinsurance * 100)}% coinsurance` : ""}{c.deductible.total > c.deductible.met ? `, ${money(c.deductible.total - c.deductible.met)} deductible left` : ""}. Collect it now so nobody chases a balance after the visit.</span>
              <div className="row wrap" style={{ gap: 8 }}>
                <button className="btn sm cta" onClick={() => collect("text")}>{collectState(c) === "requested" ? "Text the pay link again" : "Text estimate and pay link"}</button>
                <button className="btn sm" onClick={() => collect("card")}>Charge card on file</button>
              </div>
            </>}
          </div>
        )}
        <div>
          <h4 style={{ marginBottom: 6 }}>Estimate</h4>
          <div className="list small">
            <div className="row sb"><span className="muted">Billed{c.cpt.length ? ` (CPT ${c.cpt.join(", ")})` : ""}</span><span>{money(c.billed)}</span></div>
            <div className="row sb"><span className="muted">Expected allowed</span><span>{money(c.estimate.allowed)}</span></div>
            <div className="row sb"><span className="muted">Plan pays</span><span>{money(c.estimate.plan)}</span></div>
            <div className="row sb b"><span>Patient owes</span><span>{money(c.estimate.patient)}</span></div>
          </div>
        </div>
        <div>
          <div className="row sb"><h4 style={{ margin: 0 }}>Checks</h4><button className="btn sm ghost" aria-expanded={raw} onClick={() => setRaw(!raw)}>{raw ? "Hide payer reply" : "Show payer reply (271)"}</button></div>
          {raw && <pre className="mono tiny" style={{ whiteSpace: "pre-wrap", background: "var(--sand)", padding: 10, borderRadius: 10, marginTop: 6 }}>{as271(c, p.name)}</pre>}
          <div className="list small" style={{ marginTop: 6 }}>{[...c.runs].reverse().map((h, i) => <div key={i} className="row sb top"><span>{h.text}</span><span className="tiny muted nowrap">{date(h.at)} {time(h.at)}</span></div>)}</div>
          <p className="tiny muted" style={{ marginTop: 6 }}>Trace {c.trace}</p>
        </div>
      </div>
    </Drawer>
  );
}
