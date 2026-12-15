"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { shortLink } from "@/lib/links";
import { recordPayment } from "@/lib/ledger";
import { cardVolume, paymentsLast, processingFee } from "@/lib/metrics";
import { useQuery } from "@/lib/useQuery";
import { date, money, uid } from "@/lib/format";
import { callAi } from "@/lib/ai-client";
import type { Claim, ClaimStatus } from "@/lib/types";
import { BarList, Columns, StackBar, trendTo } from "@/components/charts";
import { AiChip, Avatar, Drawer, Kpi, LiveTag, PageHead } from "@/components/ui";
import { PayerMark } from "@/components/PayerMark";
import { applyDxFixes, dxHeld, openDx, queriedDx } from "@/lib/specificity";
import { eligState } from "@/lib/eligibility";

const COLS: { k: ClaimStatus; label: string; hint: string }[] = [
  { k: "eligibility", label: "Eligibility", hint: "Verify coverage" },
  { k: "prior-auth", label: "Prior auth", hint: "Payer approval needed" },
  { k: "ready", label: "Ready to submit", hint: "Coded and scrubbed" },
  { k: "submitted", label: "Submitted", hint: "Waiting on payer" },
  { k: "denied", label: "Denied", hint: "AI fix ready" },
  { k: "paid", label: "Paid", hint: "Posted from ERA" },
];

export default function Rcm() {
  const { data } = useStore();
  return data.kind === "insurance" ? <Claims /> : <Payments />;
}

function Claims() {
  const { data, update, toast } = useStore();
  const qc = useQuery("c");
  const [sel, setSel] = useState<string | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [flash, setFlash] = useState<string | null>(null);
  // Billers work in a table with bulk actions; the board stays one click away.
  const [view, setView] = useState<"queue" | "board">("queue");
  // Opens on every claim, latest first: mostly clean, submitted and paid, with the few that need the team mixed in.
  const [filter, setFilter] = useState<"work" | "all" | "dx" | ClaimStatus>("all");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  useEffect(() => { if (qc) setSel(qc); }, [qc]);
  useEffect(() => { setPicked(new Set()); }, [filter, view]);
  const jump = (k: string) => {
    if (view === "queue") { setFilter(k as ClaimStatus); return; }
    document.getElementById(`col-${k}`)?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
    setFlash(k);
    window.setTimeout(() => setFlash((f) => (f === k ? null : f)), 1600);
  };
  // A claim with an unspecified diagnosis is held: it counts under "Diagnoses to fix", not "Ready to submit".
  const held = (x: Claim) => x.status !== "denied" && x.status !== "paid" && x.status !== "submitted" && dxHeld(x);
  const heldClaims = data.claims.filter(held);
  const sendable = data.claims.filter((x) => x.status === "ready" && !held(x));
  const queue = (["denied", "prior-auth", "eligibility", "ready"] as ClaimStatus[]).map((k) => {
    const items = data.claims.filter((x) => x.status === k && !(k === "ready" && held(x)));
    return { k, n: items.length, amt: items.reduce((s, x) => s + x.billed, 0), label: k === "denied" ? "Denials with AI fixes" : k === "prior-auth" ? "Prior auths to send" : k === "eligibility" ? "Coverage to verify" : "Ready to submit" };
  });
  const pt = (id: string) => data.patients.find((p) => p.id === id)!;
  const c = data.claims.find((x) => x.id === sel) ?? null;
  const now = Date.now();
  const paid30 = data.claims.filter((x) => x.status === "paid" && now - new Date(x.dos).getTime() < 30 * 86400000);
  const ar = data.claims.filter((x) => x.status === "submitted").reduce((s, x) => s + x.billed, 0);
  const denials = data.claims.filter((x) => x.status === "denied");
  const clean = data.claims.length ? Math.round((1 - denials.length / data.claims.length) * 100) : 100;
  // Insurance paid per week, the last 8 weeks, this week last. The sample claims only reach back a few weeks,
  // so earlier weeks follow the practice's 30-day pace; the last four add up to the 30-day total.
  const WK = 7 * 86400000;
  const paidTotal = paid30.reduce((s2, x) => s2 + x.paid, 0);
  const pace = trendTo("insw", paidTotal / 4, paidTotal / 4 * 0.22, 8, 0, 0.55);
  const last4 = pace.slice(4).reduce((a, b) => a + b, 0) || 1;
  const weekly = pace.map((v, i) => ({
    label: i === 7 ? "This wk" : date(new Date(now - (7 - i) * WK - 6 * 86400000).toISOString(), { month: "short", day: "numeric" }),
    values: [Math.round((v / last4) * paidTotal)],
  }));
  // Open A/R by age: the typical spread for a practice that submits the same day (most of it under two weeks).
  const aging = ([["0–14 days", 0.62], ["15–30 days", 0.24], ["31–60 days", 0.1], ["Over 60", 0.04]] as const).map(([label, f], i) => ({
    label, value: Math.round(ar * f), color: ["var(--ariya-blue)", "var(--ariya-pastel-blue)", "var(--ariya-pastel-butter)", "var(--ariya-pastel-pink)"][i],
  }));
  const byStatus = ([["Paid", ["paid"], "var(--ariya-pastel-green)"], ["Waiting on payer", ["submitted"], "var(--ariya-pastel-blue)"], ["Ready to send", ["ready"], "var(--ariya-blue)"], ["Needs work", ["denied", "prior-auth", "eligibility"], "var(--ariya-pastel-pink)"]] as const)
    .map(([label, ks, color]) => ({ label, value: data.claims.filter((x) => (ks as readonly string[]).includes(x.status)).length, color }));
  const pays30 = paymentsLast(data, 30, now);
  const volume = cardVolume(pays30);

  function move(id: string, status: ClaimStatus, text: string, patch: Partial<Claim> = {}) {
    update((d) => {
      const x = d.claims.find((y) => y.id === id)!;
      // A held claim keeps its scrubber note until the diagnosis is fixed.
      Object.assign(x, status === "ready" && dxHeld(x) ? { ...patch, aiNote: x.aiNote } : patch);
      x.status = status;
      x.history.push({ at: new Date().toISOString(), text });
      if (status === "paid") {
        recordPayment(d, { patientId: x.patientId, amount: x.paid, method: "Insurance (ERA)", kind: `Claim ${x.id}` });
        d.activity.unshift({ at: new Date().toISOString(), text: `${x.payer} paid ${money(x.paid)} on ${x.id}; posted automatically`, module: "RCM" });
      }
    });
  }
  const WORK: ClaimStatus[] = ["denied", "prior-auth", "eligibility", "ready"];
  const elig = data.eligibility ?? [];
  const eligBlocked = elig.filter((x) => eligState(x) === "blocked");
  const lastAt = (x: Claim) => x.history[x.history.length - 1]?.at ?? x.dos;
  const rank = (st: ClaimStatus) => { const i = WORK.indexOf(st); return i < 0 ? 9 : i; };
  const rows = data.claims
    .filter((x) => filter === "all" || (filter === "work" ? WORK.includes(x.status) || held(x) : filter === "dx" ? held(x) || (x.status === "denied" && dxHeld(x)) : x.status === filter))
    .sort((a, b) => filter === "all" ? lastAt(b).localeCompare(lastAt(a)) || rank(a.status) - rank(b.status) : rank(a.status) - rank(b.status) || b.billed - a.billed);
  const pickedRows = rows.filter((x) => picked.has(x.id));
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  function recode(id: string) {
    let n = 0;
    update((d) => {
      const x = d.claims.find((y) => y.id === id)!;
      n = applyDxFixes(x);
      if (!dxHeld(x) && x.status !== "denied") x.aiNote = "Diagnoses coded to the highest specificity. No scrubber errors.";
    });
    return n;
  }
  function bulk(kind: "submit" | "fix" | "verify" | "recode") {
    if (kind === "recode") {
      const target = pickedRows.filter((x) => held(x) && openDx(x).some((i) => i.suggest));
      target.forEach((x) => recode(x.id));
      setPicked(new Set());
      toast(`${target.length} claim${target.length === 1 ? "" : "s"} recoded to the most specific diagnosis`);
      return;
    }
    const target = pickedRows.filter((x) => (kind === "submit" ? x.status === "ready" && !held(x) : kind === "fix" ? x.status === "denied" : x.status === "eligibility"));
    target.forEach((x) => kind === "submit" ? move(x.id, "submitted", "Claim scrubbed and submitted (837P) in batch")
      : kind === "fix" ? (recode(x.id), move(x.id, "submitted", "Corrected claim resubmitted with AI fix", { denialReason: undefined, aiNote: undefined }))
      : move(x.id, "ready", "Eligibility verified (270/271): active coverage", { aiNote: "Codes validated. No scrubber errors." }));
    setPicked(new Set());
    toast(`${target.length} claim${target.length === 1 ? "" : "s"} ${kind === "submit" ? "submitted" : kind === "fix" ? "fixed and resubmitted" : "verified"} (simulated)`);
  }
  const STATUS_TONE: Record<ClaimStatus, string> = { eligibility: "", "prior-auth": "warn", ready: "peri", submitted: "", denied: "bad", paid: "ok" };
  const STATUS_LABEL: Record<ClaimStatus, string> = { eligibility: "Verify coverage", "prior-auth": "Prior auth", ready: "Ready", submitted: "Submitted", denied: "Denied", paid: "Paid" };
  const ageDays = (iso: string) => Math.max(0, Math.round((now - new Date(iso).getTime()) / 86400000));

  function batchSubmit() {
    sendable.forEach((x) => move(x.id, "submitted", "Claim scrubbed and submitted (837P) in batch"));
    toast(`${sendable.length} claims submitted to the clearinghouse (simulated)${heldClaims.length ? `. ${heldClaims.length} held for a diagnosis fix` : ""}`);
  }
  function payerResponses() {
    const subs = data.claims.filter((x) => x.status === "submitted");
    subs.forEach((x, i) => {
      if (i % 5 === 4) move(x.id, "denied", "Denied: CO-16: Missing modifier 25", { denialReason: "CO-16: Missing modifier 25", aiNote: "Fix: add modifier 25 to E/M line, documentation supports separate service. Ready to resubmit." });
      else { const allowed = Math.round(x.billed * 0.74); move(x.id, "paid", `ERA received, ${money(allowed - x.patientResp)} posted automatically`, { allowed, paid: allowed - x.patientResp }); }
    });
    toast(`${subs.length} payer responses received and posted`);
  }

  // Surgical practices bill insurance almost entirely, so the card-payments volume tile stays off their billing board.
  const surgical = !!(data.asc || data.payouts);
  return (
    <div className="page">
      <PageHead title="Billing and claims" sub="Eligibility, prior auth, coding, claims, denials, and payment posting, run by Arrow with your team in the loop.">
        <button className="btn" onClick={payerResponses}>Simulate payer responses</button>
        <button className="btn cta" onClick={batchSubmit} disabled={!sendable.length}>Submit all ready ({sendable.length})</button>
      </PageHead>
      <div className={`grid ${surgical ? "g3" : "g4"}`} style={{ marginBottom: 16 }}>
        <Kpi label="Insurance collected, 30 days" value={money(paid30.reduce((s, x) => s + x.paid, 0))} delta={`${paid30.length} claims paid`} up trend={weekly.map((w) => w.values[0])} bars />
        <Kpi label="Open A/R" value={money(ar)} delta="Avg 11 days to pay" trend={trendTo("ar", ar, ar * 0.12, 8, 0, 1)} trendTone="ok" />
        <Kpi label="Clean claim rate" value={`${clean}%`} delta={denials.length === 1 ? "1 denial, fix ready" : denials.length ? `${denials.length} denials, each with a fix` : "No denials"} up={clean > 90} trend={trendTo("ccr", clean, 2, 8, 0, 0.9).map((v) => Math.min(100, v))} trendTone="ok" />
        {!surgical && <Kpi label="Arrow Payments volume, 30 days" value={money(volume)} delta={`${money(processingFee(pays30))} in fees, 2.9% + 30¢`} trend={trendTo("vol", volume, volume * 0.08, 8, 0, 0.9)} />}
      </div>
      <div className="rcm-viz">
        <section className="card" aria-labelledby="rcm-wk-h">
          <div className="ch"><h2 id="rcm-wk-h" className="h3">Insurance paid per week</h2><span className="tiny muted">Last 8 weeks</span></div>
          <Columns data={weekly} series={[{ name: "Paid", color: "var(--ariya-blue)" }]} fmt={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : money(v))} height={104} label="Insurance paid per week, last 8 weeks" />
        </section>
        <section className="card" aria-labelledby="rcm-st-h">
          <div className="ch"><h2 id="rcm-st-h" className="h3">Claims by status</h2><span className="tiny muted">{data.claims.length} claims</span></div>
          <StackBar parts={byStatus} fmt={(v) => String(v)} label="Claims by status" />
          <div className="ch" style={{ marginTop: 18 }}><h3 className="small b" style={{ margin: 0 }}>Open A/R by age</h3><span className="tiny muted">{money(aging.reduce((s2, a) => s2 + a.value, 0))}</span></div>
          <StackBar parts={aging} label="Open A/R by age" />
        </section>
      </div>
      <div className="wq" aria-label="Work queue">
        <span className="wq-h">Needs your team</span>
        {queue.map((q) => (
          <button key={q.k} className={`wq-i ${q.k === "denied" && q.n ? "hot" : ""}`} disabled={!q.n} onClick={() => jump(q.k)}>
            <span className="wq-n">{q.n}</span>
            <span><span className="b">{q.label}</span><span className="tiny muted" style={{ display: "block" }}>{q.n ? `${money(q.amt)} billed` : "All clear"}</span></span>
          </button>
        ))}
        <button className={`wq-i ${heldClaims.length ? "hot" : ""}`} disabled={!heldClaims.length} onClick={() => { setFilter("dx"); setView("queue"); }}>
          <span className="wq-n">{heldClaims.length}</span>
          <span><span className="b">Unspecified diagnoses</span><span className="tiny muted" style={{ display: "block" }}>{heldClaims.length ? "Held before they deny" : "All coded to the max"}</span></span>
        </button>
        {elig.length > 0 && <Link href="/eligibility" className={`wq-i ${eligBlocked.length ? "hot" : ""}`}>
          <span className="wq-n">{eligBlocked.length}</span>
          <span><span className="b">Coverage before visits</span><span className="tiny muted" style={{ display: "block" }}>{eligBlocked.length ? `${money(eligBlocked.reduce((s2, x) => s2 + x.billed, 0))} would deny` : `${elig.length} upcoming checked`}</span></span>
        </Link>}
      </div>
      <div className="row sb wrap" style={{ marginBottom: 10 }}>
        <div className="seg wrapping" aria-label="Show claims">
          {([["all", "All"], ["work", "Needs work"], ["dx", "Diagnosis"], ["denied", "Denied"], ["prior-auth", "Prior auth"], ["eligibility", "Eligibility"], ["ready", "Ready"], ["submitted", "Submitted"], ["paid", "Paid"]] as const).map(([k, l]) => (
            <button key={k} className={filter === k ? "on" : ""} aria-pressed={filter === k} onClick={() => { setFilter(k); setView("queue"); }}>{l}</button>
          ))}
        </div>
        <div className="seg" aria-label="Layout">
          <button className={view === "queue" ? "on" : ""} aria-pressed={view === "queue"} onClick={() => setView("queue")}>Table</button>
          <button className={view === "board" ? "on" : ""} aria-pressed={view === "board"} onClick={() => setView("board")}>Board</button>
        </div>
      </div>
      {view === "queue" && (
        <div className="rcm-q">
          <div className="card pad0">
            {picked.size > 0 && (
              <div className="bulk" role="toolbar" aria-label="Bulk actions">
                <span className="b">{picked.size} selected</span>
                {pickedRows.some((x) => x.status === "denied") && <button className="btn sm cta" onClick={() => bulk("fix")}>Apply AI fixes and resubmit</button>}
                {pickedRows.some((x) => held(x) && openDx(x).some((i) => i.suggest)) && <button className="btn sm cta" onClick={() => bulk("recode")}>Apply specific codes</button>}
                {pickedRows.some((x) => x.status === "ready" && !held(x)) && <button className="btn sm cta" onClick={() => bulk("submit")}>Submit</button>}
                {pickedRows.some((x) => x.status === "eligibility") && <button className="btn sm" onClick={() => bulk("verify")}>Verify coverage</button>}
                <button className="btn sm ghost" onClick={() => setPicked(new Set())}>Clear</button>
              </div>
            )}
            <div className="tw">
              <table className="t dense resp">
                <thead><tr>
                  <th className="ck"><input type="checkbox" aria-label="Select all" checked={rows.length > 0 && picked.size === rows.length} onChange={(e) => setPicked(e.target.checked ? new Set(rows.map((x) => x.id)) : new Set())} /></th>
                  <th>Patient</th><th>Claim</th><th>Payer</th><th>Codes</th><th>Status</th><th>Next step</th><th className="right">Age</th><th className="right">Billed</th>
                </tr></thead>
                <tbody>
                  {rows.map((x) => (
                    <tr key={x.id} className={`click ${picked.has(x.id) ? "picked" : ""}`} onClick={() => setSel(x.id)}>
                      <td className="ck" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${x.id}`} checked={picked.has(x.id)} onChange={() => toggle(x.id)} /></td>
                      <td className="b">{pt(x.patientId).name}</td>
                      <td className="mono">{x.id}</td>
                      <td><PayerMark payer={x.payer} /></td>
                      <td className="mono">{x.codes.join(", ")}{x.icd.length ? <span className="tiny muted"> · {x.icd.join(", ")}</span> : null}</td>
                      <td>{held(x) ? <span className="pill bad">{queriedDx(x).length && !openDx(x).length ? "Query sent" : "Fix diagnosis"}</span> : <span className={`pill ${STATUS_TONE[x.status]}`}>{STATUS_LABEL[x.status]}</span>}</td>
                      <td className="small" title={[x.denialReason, x.aiNote].filter(Boolean).join(" · ")}>{x.denialReason ? <span className="down">{x.denialReason}</span> : null}{x.aiNote && x.status !== "paid" && x.status !== "submitted" ? <span className="ai-line">{x.aiNote}</span> : x.denialReason ? null : <span className="muted">{x.status === "submitted" ? "Waiting on payer" : x.status === "paid" ? "Posted from ERA" : "-"}</span>}</td>
                      <td className="right muted">{ageDays(x.dos)}d</td>
                      <td className="right">{money(x.billed)}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && <tr><td colSpan={9} className="empty">Nothing here. The queue is clear.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
      {denials.length > 0 && (
        <div className="card rcm-why">
          <div className="ch"><h2>Why claims get denied</h2></div>
          <p className="tiny muted" style={{ marginBottom: 8 }}>{denials.length} open denials · {money(denials.reduce((s, x) => s + x.billed, 0))}</p>
          <BarList fmt={(v) => `${v} claim${v === 1 ? "" : "s"}`} rows={(() => {
            const m: Record<string, number> = {};
            denials.forEach((x) => { const k = x.denialReason ?? "Other"; m[k] = (m[k] ?? 0) + 1; });
            return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: k, value: v, color: "var(--ariya-pastel-pink)" }));
          })()} />
          <p className="tiny muted" style={{ marginTop: 10 }}>Arrow has a fix drafted for each one. Fixing the top reason prevents most repeat denials.</p>
        </div>
      )}
        </div>
      )}
      {view === "board" && (
      <div className="kanban">
        {COLS.map((col) => {
          const items = data.claims.filter((x) => x.status === col.k);
          return (
            <div key={col.k} id={`col-${col.k}`} className={`kcol ${flash === col.k ? "flash" : ""}`}>
              <h4><span>{col.label}</span><span className="muted">{items.length}</span></h4>
              <div className="tiny muted" style={{ padding: "0 4px", marginTop: -6 }}>{col.hint}</div>
              {items.length === 0 && <p className="tiny muted kempty">Nothing here</p>}
              {items.slice(0, open[col.k] || col.k === "denied" ? 999 : 6).map((x) => (
                <button key={x.id} className="kcard" onClick={() => setSel(x.id)}>
                  <div className="row sb"><span className="b small">{pt(x.patientId).name}</span><span className="small">{money(x.billed)}</span></div>
                  <div className="tiny muted">{x.id} · <PayerMark payer={x.payer} size={11} /> · {date(x.dos)}</div>
                  <div className="tiny" style={{ marginTop: 4 }}>{x.codes.join(", ")}</div>
                  {x.denialReason && <div className="tiny down" style={{ marginTop: 4 }}>{x.denialReason}</div>}
                  {x.aiNote && x.status !== "paid" && x.status !== "submitted" && <div className="tiny ai" style={{ marginTop: 4 }}>{x.aiNote}</div>}
                </button>
              ))}
              {items.length > 6 && col.k !== "denied" && <button className="btn sm ghost kmore" aria-expanded={!!open[col.k]} onClick={() => setOpen((o) => ({ ...o, [col.k]: !o[col.k] }))}>{open[col.k] ? "Show fewer" : `Show all ${items.length}`}</button>}
            </div>
          );
        })}
      </div>
      )}
      {c && <ClaimDrawer c={c} onClose={() => setSel(null)} move={move} recode={recode} />}
    </div>
  );
}

function ClaimDrawer({ c, onClose, move, recode }: { c: Claim; onClose: () => void; move: (id: string, s: ClaimStatus, t: string, p?: Partial<Claim>) => void; recode: (id: string) => number }) {
  const { data, update, toast } = useStore();
  const isHeld = c.status !== "denied" && dxHeld(c);
  function query(code: string) {
    update((d) => {
      const x = d.claims.find((y) => y.id === c.id)!;
      const i = x.dxCheck!.issues.find((y) => y.code === code)!;
      const at = new Date().toISOString();
      i.queried = at;
      x.history.push({ at, text: `Coding query sent to the clinician: ${i.code} needs ${i.needs.toLowerCase()}` });
      d.tasks.unshift({ id: uid("task"), text: `Coding query on ${x.id} for ${data.patients.find((p) => p.id === x.patientId)?.name}: ${i.code} needs ${i.needs.toLowerCase()}. Add it to the note to release the claim.`, module: "RCM", href: `/rcm?c=${x.id}`, done: false });
    });
    toast("Query sent to the clinician's tasks");
  }
  const p = data.patients.find((x) => x.id === c.patientId)!;
  const [appeal, setAppeal] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<boolean | null>(null);
  async function draftAppeal() {
    setBusy(true);
    const res = await callAi({ mode: "appeal", practice: data.practice, payer: c.payer, claimId: c.id, dos: date(c.dos, { month: "short", day: "numeric", year: "numeric" }), reason: c.denialReason ?? "", codes: c.codes, icd: c.icd, note: p.notes[0]?.sections.map((s) => `${s.title}: ${s.body}`).join(" ") ?? "" });
    setLive(res.live);
    setAppeal(res.text ?? "");
    setBusy(false);
  }
  return (
    <Drawer title={`Claim ${c.id}`} onClose={onClose}>
      <div className="stack s16">
        <div className="row"><Avatar name={p.name} patient={p} /><div><Link href={`/patients/${p.id}`} className="b">{p.name}</Link><div className="tiny muted"><PayerMark payer={c.payer} size={12} /> · ID {p.memberId}</div></div></div>
        <div className="list small">
          {c.status === "denied" && c.denialReason && <div className="row sb"><span className="muted">Denied</span><span className="pill bad">{c.denialReason}</span></div>}
          <div className="row sb"><span className="muted">Date of service</span><span>{date(c.dos, { month: "short", day: "numeric", year: "numeric" })}</span></div>
          <div className="row sb"><span className="muted">CPT</span><span>{c.codes.join(", ")}</span></div>
          <div className="row sb"><span className="muted">ICD-10</span><span>{c.icd.join(", ")}</span></div>
          {c.allowed || c.paid
            ? <div className="row sb"><span className="muted">Billed / allowed / paid</span><span>{money(c.billed)} / {money(c.allowed)} / {money(c.paid)}</span></div>
            : <div className="row sb"><span className="muted">Billed</span><span>{money(c.billed)}</span></div>}
          <div className="row sb"><span className="muted">Patient responsibility</span><span>{money(c.patientResp)}</span></div>
        </div>
        {(c.dxCheck?.issues ?? []).length > 0 && (
          <div className="stack s8">
            <h4 style={{ margin: 0 }}>Diagnosis specificity</h4>
            {c.dxCheck!.issues.map((i) => (
              <div key={i.code} className="stack s8" style={{ padding: 14, borderRadius: 14, background: i.fixed ? "var(--sand)" : "var(--bad2)" }}>
                {i.fixed ? <div className="small"><span className="mono">{i.code}</span> recoded to <span className="mono b">{i.fixed}</span>{i.suggest ? ` · ${i.suggest.label}` : ""}</div> : <>
                  <div className="small"><span className="mono b">{i.code}</span> {i.label}. {i.billable ? "Unspecified" : "Not billable"}: needs {i.needs.toLowerCase()}. Payers deny this as CO-16 (M76).</div>
                  {i.suggest ? <>
                    <div className="small">Most specific code the note supports: <span className="mono b">{i.suggest.code}</span> {i.suggest.label}</div>
                    {i.evidence && <div className="tiny muted">{i.evidence}</div>}
                    <div><button className="btn sm cta" onClick={() => { recode(c.id); toast(`Recoded to ${i.suggest!.code}`); }}>Use {i.suggest.code}</button></div>
                  </> : i.queried
                    ? <div className="small">Query sent {date(i.queried)}. The claim goes out once the clinician adds the detail to the note.</div>
                    : <><div className="small">The note doesn&apos;t say enough to pick the code. Ask the clinician to add it.</div><div><button className="btn sm ink" onClick={() => query(i.code)}>Send coding query</button></div></>}
                </>}
              </div>
            ))}
          </div>
        )}
        {c.aiNote && <div className="card row top" style={{ gap: 10, background: "var(--peri3)", borderColor: "var(--peri2)" }}><span style={{ flex: "none" }}><AiChip label="Arrow" /></span><span className="small">{c.aiNote.replace(/^Fix: (.)/, (_, a: string) => a.toUpperCase())}</span></div>}
        <div className="row wrap">
          {c.status === "eligibility" && <button className="btn ink" onClick={() => { move(c.id, "ready", "Eligibility verified (270/271): active coverage, $30 copay", { aiNote: "Codes validated. No scrubber errors." }); toast("Eligibility verified"); }}>Verify eligibility</button>}
          {c.status === "prior-auth" && <button className="btn ink" onClick={() => { move(c.id, "ready", "Prior authorization approved, auth #PA" + Math.floor(Math.random() * 900000 + 100000), { aiNote: "Auth approved and attached." }); toast("Prior auth submitted and approved (simulated)"); }}>Submit prior auth</button>}
          {c.status === "ready" && <button className="btn cta" disabled={isHeld} title={isHeld ? "Held until every diagnosis is coded to the most specific level" : undefined} onClick={() => { move(c.id, "submitted", "Claim scrubbed and submitted (837P)"); toast("Submitted"); }}>Submit claim</button>}
          {c.status === "submitted" && <button className="btn" onClick={() => { const allowed = Math.round(c.billed * 0.74); move(c.id, "paid", `ERA received, ${money(allowed - c.patientResp)} posted automatically`, { allowed, paid: allowed - c.patientResp }); }}>Simulate payment</button>}
          {c.status === "denied" && <button className="btn cta" style={{ flex: "1 1 200px" }} onClick={() => { recode(c.id); move(c.id, "submitted", "Corrected claim resubmitted with AI fix", { denialReason: undefined, aiNote: undefined }); toast("Fixed and resubmitted"); onClose(); }}>Apply fix and resubmit</button>}
          {c.status === "denied" && <button className="btn" style={{ flex: "1 1 200px" }} onClick={draftAppeal} disabled={busy}>{busy ? <span className="dots">Writing</span> : "Draft appeal letter"}</button>}
        </div>
        {appeal && (
          <div className="stack">
            <div className="row sb"><h4>Appeal letter</h4><LiveTag live={live} /></div>
            <textarea className="in" style={{ minHeight: 260 }} value={appeal} onChange={(e) => setAppeal(e.target.value)} />
            <button className="btn ink" onClick={() => { move(c.id, "submitted", "Appeal submitted with visit documentation", { aiNote: "Appeal submitted. Payer decision typically in 30 days." }); toast("Appeal submitted (simulated)"); onClose(); }}>Submit appeal</button>
          </div>
        )}
        <div>
          <h4 style={{ marginBottom: 6 }}>History</h4>
          <div className="list small">{c.history.map((h, i) => <div key={i} className="row sb top"><span>{h.text}</span><span className="tiny muted nowrap">{date(h.at)}</span></div>)}</div>
        </div>
      </div>
    </Drawer>
  );
}

function Payments() {
  const { data, specialty, update, toast } = useStore();
  const now = Date.now();
  const [tab, setTab] = useState<"payments" | "members" | "balances">("payments");
  const pt = (id: string) => data.patients.find((p) => p.id === id)!;
  const pays = useMemo(() => [...data.payments].sort((a, b) => b.at.localeCompare(a.at)), [data.payments]);
  const p30 = paymentsLast(data, 30, now);
  const total30 = p30.reduce((s, p) => s + p.amount, 0);
  const members = data.patients.filter((p) => p.membership);
  const mrr = members.reduce((s, p) => s + Number((p.membership!.match(/\$(\d+)/) || [0, 0])[1]), 0);
  const owed = data.patients.filter((p) => p.balance > 0);
  const superbill = data.specialty === "functional-medicine";

  function textPay(id: string) {
    const p = pt(id);
    update((d) => {
      d.threads.unshift({ id: uid("th"), patientId: id, subject: "Balance due", unread: false, status: "open", assignee: "Billing", priority: "normal", messages: [{ id: uid("m"), dir: "out", channel: "sms", author: "Billing", body: `Hi ${p.firstName}, you have a balance of ${money(p.balance, true)} at ${d.practice}. Pay here: ${shortLink("pay", id, specialty)}`, at: new Date().toISOString() }] });
    });
    toast(`Text-to-pay sent to ${p.pet?.owner ?? p.name} (simulated)`);
  }
  function collectAll() {
    update((d) => {
      d.patients.filter((p) => p.balance > 0).forEach((p) => {
        recordPayment(d, { patientId: p.id, amount: p.balance, method: "Card on file", kind: "Balance" });
      });
    });
    toast("Charged all cards on file (simulated)");
  }

  return (
    <div className="page">
      <PageHead title="Payments" sub="Card on file, tap to pay, text-to-pay, memberships, and packages, all reconciled to the chart.">
        {superbill && <button className="btn" onClick={() => toast("Superbills generated for 12 visits and sent to patient portals (simulated)")}>Generate superbills</button>}
        <button className="btn cta" onClick={collectAll} disabled={!owed.length}>Collect all balances ({owed.length})</button>
      </PageHead>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Kpi label="Collected, 30 days" value={money(total30)} delta={`${p30.length} payments`} up />
        <Kpi label="Membership revenue" value={`${money(mrr)}/mo`} delta={`${members.length} active members`} up />
        <Kpi label="Outstanding balances" value={money(owed.reduce((s, p) => s + p.balance, 0))} delta={`${owed.length} ${data.kind === "vet" ? "clients" : "patients"}`} />
        <Kpi label="Arrow Payments fee, 30 days" value={money(processingFee(p30))} delta="2.9% + 30¢ per card payment, no separate processor" />
      </div>
      <div className="tabs">
        <button className={tab === "payments" ? "on" : ""} onClick={() => setTab("payments")}>Payments</button>
        <button className={tab === "members" ? "on" : ""} onClick={() => setTab("members")}>{data.kind === "vet" ? "Wellness plans" : "Memberships"} ({members.length})</button>
        <button className={tab === "balances" ? "on" : ""} onClick={() => setTab("balances")}>Balances ({owed.length})</button>
      </div>
      <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Patient accounts">
        <table className="t resp">
          {tab === "payments" && (<>
            <thead><tr><th>Date</th><th>Who</th><th>For</th><th>Method</th><th className="right">Amount</th></tr></thead>
            <tbody>{pays.slice(0, 40).map((x) => <tr key={x.id}><td>{date(x.at)}</td><td><Link href={`/patients/${x.patientId}`}>{pt(x.patientId).name}</Link></td><td>{x.kind}</td><td>{x.method}</td><td className="right">{money(x.amount, true)}</td></tr>)}</tbody>
          </>)}
          {tab === "members" && (<>
            <thead><tr><th>Member</th><th>Plan</th><th>Since</th><th>Next charge</th><th className="right">Lifetime value</th></tr></thead>
            <tbody>{members.map((p, i) => <tr key={p.id}><td><Link href={`/patients/${p.id}`} className="b">{p.name}</Link></td><td>{p.membership}</td><td>{date(new Date(now - (i + 3) * 41 * 86400000).toISOString(), { month: "short", year: "numeric" })}</td><td>{date(new Date(now + ((i % 27) + 1) * 86400000).toISOString())}</td><td className="right">{money(p.ltv)}</td></tr>)}</tbody>
          </>)}
          {tab === "balances" && (<>
            <thead><tr><th>Who</th><th>Last visit</th><th className="right">Balance</th><th /></tr></thead>
            <tbody>
              {owed.map((p) => <tr key={p.id}><td><Link href={`/patients/${p.id}`} className="b">{p.name}</Link></td><td>{p.lastVisit ? date(p.lastVisit) : "-"}</td><td className="right down b">{money(p.balance, true)}</td><td className="right"><button className="btn sm" onClick={() => textPay(p.id)}>Text-to-pay</button></td></tr>)}
              {owed.length === 0 && <tr><td colSpan={4} className="empty">All balances collected.</td></tr>}
            </tbody>
          </>)}
        </table>
      </div>
    </div>
  );
}
