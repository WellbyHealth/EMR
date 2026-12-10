"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { date, money } from "@/lib/format";
import {
  COL_LABEL, DEDUCTIONS, FORMULAS, REQUIRED, STATUS_LABEL, addMonths, backfillVariance, describeTerms, detectColumns, expectedPayment,
  formulaName, import835, importCases, importContracts, importHistory, importPayments, isIdrPayment, monthKey, monthLabel, monthStart, parseCsv,
  ASC_ID, STREAM_LABEL, linesForPayment, participants, pctS, streamOf, sample835, sampleCasesCsv, sampleContractsCsv, sampleHistoryCsv, stmt, termsAt, toCsv, waitingOnPayment,
  type ColKey, type ColumnMap, type FacilityRules, type PayoutBook, type Stream, type FormulaCode, type ImportKind, type ImportResult, type PayCase, type PayKind, type PayoutLine, type Period, type Statement, type Terms,
} from "@/lib/payouts";
import { readXlsx } from "@/lib/xlsx";
import type { PracticeData } from "@/lib/types";
import { usePayouts } from "@/components/Payouts";
import { ClinicianAvatar, Drawer, EmptyState, Kpi, Modal, PageHead } from "@/components/ui";
import { Icon } from "@/components/Icon";

type Tab = "close" | "statements" | "cases" | "contracts" | "import";
const TABS: [Tab, string][] = [["close", "Close the month"], ["statements", "Statements"], ["cases", "Cases and payments"], ["contracts", "Contracts and formulas"], ["import", "Import and history"]];
const ADMIN = "Ana Ruiz";
const OWNER = "Dr. Adrian Vance";
const m2 = (n: number) => money(n, true);
const signed = (n: number) => (n < 0 ? `−${m2(-n)}` : m2(n));
const KIND_LABEL: Record<PayKind, string> = { initial: "Insurance", "idr-award": "IDR award", patient: "Patient", refund: "Takeback" };
const STATUS_PILL: Record<Period["status"], string> = { historical: "bad", reconstructed: "peri", closed: "ok", review: "warn", open: "" };

/** Who a claim line pays: a physician, or the surgery center for the facility fee. */
const payeeName = (data: PracticeData, id: string) => (id === ASC_ID ? data.payouts?.facility?.name ?? "Surgery center" : data.providers.find((p) => p.id === id)?.name ?? id);
const lineWho = (data: PracticeData, l: { surgeonId: string; role: string; stream?: Stream }) => {
  const st = l.stream ?? "surgery";
  return st === "surgery" ? `${payeeName(data, l.surgeonId)} (${l.role})` : st === "anesthesia" ? `${payeeName(data, l.surgeonId)} (anesthesia)` : `${payeeName(data, l.surgeonId)} (facility fee)`;
};
const STREAM_FORMULAS: Record<Stream, FormulaCode[]> = { surgery: ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8"], anesthesia: ["F13"], facility: ["F14"] };

/** A month's collections split three ways: the surgeons' professional fee, anesthesia, and the ASC facility fee, with what each paid out. */
function streamTotals(book: PayoutBook, k: string) {
  const idx = new Map(book.cases.map((c) => [c.id, c]));
  const out: Record<Stream, { collected: number; paid: number; cases: Set<string> }> = { surgery: { collected: 0, paid: 0, cases: new Set() }, anesthesia: { collected: 0, paid: 0, cases: new Set() }, facility: { collected: 0, paid: 0, cases: new Set() } };
  for (const p of book.payments) {
    if (monthKey(p.at) !== k) continue;
    const l = idx.get(p.caseId)?.lines.find((x) => x.id === p.lineId);
    if (!l) continue;
    const st = streamOf(l);
    out[st].collected += p.amount; out[st].cases.add(p.caseId);
    for (const x of linesForPayment(book, p, idx)) out[st].paid += x.amount;
  }
  return out;
}

const collectedIn = (book: { payments: { at: string; amount: number }[] }, k: string) => book.payments.filter((p) => monthKey(p.at) === k).reduce((s, p) => s + p.amount, 0);

function download(name: string, text: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Payouts() {
  const { data, setSpecialty } = useStore();
  const qTab = useQuery("tab");
  const [tab, setTab] = useState<Tab>("close");
  const [surgeon, setSurgeon] = useState("p1");
  const book = data.payouts;
  const review = book?.periods.find((p) => p.status === "review") ?? book?.periods.filter((p) => p.status === "closed").slice(-1)[0];
  const [period, setPeriod] = useState<string>(review?.key ?? monthKey(new Date()));
  useEffect(() => { if (qTab && TABS.some(([k]) => k === qTab)) setTab(qTab as Tab); }, [qTab]);
  const all = usePayouts();

  if (!book) {
    return (
      <div className="page stack s16">
        <PageHead title="Physician payouts" />
        <div className="card">
          <EmptyState icon="dollar" title="Physician payouts are for surgical groups" hint="Each surgeon is paid from what the practice collects on their cases, under their own contract: primary and assistant splits, IDR cases, overhead, salary draws and expenses. Switch to the sample spine and orthopedic group to try it."
            action={<button className="btn ink" onClick={() => setSpecialty("spine-ortho")}>Switch to a sample spine and ortho group</button>} />
        </div>
      </div>
    );
  }
  const openKey = book.periods.find((p) => p.status === "open")?.key ?? monthKey(new Date());
  const sum = (k: string, f: (s: Statement) => number) => data.providers.reduce((s, p) => { const x = stmt(all, p.id, k); return s + (x ? f(x) : 0); }, 0);
  const reviewKey = book.periods.find((p) => p.status === "review")?.key;
  const lastClosed = book.periods.filter((p) => p.status === "closed").slice(-1)[0]?.key;
  const ytd = book.periods.filter((p) => p.key.slice(0, 4) === openKey.slice(0, 4) && p.status !== "historical").map((p) => p.key);
  const ytdPay = ytd.reduce((s, k) => s + sum(k, (x) => x.payout), 0);
  const ytdColl = book.payments.filter((p) => ytd.includes(monthKey(p.at))).reduce((s, p) => s + p.amount, 0);
  const idrOpen = book.cases.filter((c) => c.idr && (c.idr.status === "filed" || c.idr.status === "negotiation")).length;
  const idrWon = book.payments.filter((p) => p.kind === "idr-award" && p.at.slice(0, 4) === openKey.slice(0, 4)).reduce((s, p) => s + p.amount, 0);
  const rp = reviewKey ? book.periods.find((p) => p.key === reviewKey)! : undefined;

  const go = (t: Tab, s?: string, k?: string) => { if (s) setSurgeon(s); if (k) setPeriod(k); setTab(t); window.scrollTo({ top: 0, behavior: "smooth" }); };

  return (
    <div className="page stack s16 payouts">
      <PageHead title="Physician payouts" sub={`${data.practice}. Every surgeon's pay from what was actually collected on their cases, under their own contract, with the formula behind each line.`}>
        <button className="btn" onClick={() => go("import")}><Icon name="layers" /> Import</button>
        <button className="btn" onClick={() => exportPeriod(data, all, period)}><Icon name="arrow" /> Export {monthLabel(period, true)}</button>
      </PageHead>

      <div className="grid g4">
        {rp && reviewKey
          ? <Kpi tone="warn" icon="claim" label={`${monthLabel(reviewKey)} to close`} value={money(sum(reviewKey, (x) => x.payout))} delta={`${Object.keys(rp.approvals).length} of ${data.providers.length} physicians signed off`} />
          : <Kpi tone="ok" icon="check" label="Last closed" value={lastClosed ? monthLabel(lastClosed) : "None yet"} delta="Nothing waiting to close" />}
        <Kpi tone="info" icon="pulse" label={`${monthLabel(openKey)} so far`} value={money(sum(openKey, (x) => x.production))} delta={`Production from ${money(collectedIn(book, openKey))} collected, calculated as payments post`} />
        <Kpi tone="ok" icon="dollar" label={`Paid to physicians, ${openKey.slice(0, 4)}`} value={money(ytdPay)} delta={`${ytdColl ? Math.round((ytdPay / ytdColl) * 100) : 0}% of collections after draws and expenses`} />
        <Kpi tone="bill" icon="flag" label="IDR" value={money(idrWon)} delta={`Awards collected this year · ${idrOpen} disputes open`} />
      </div>

      <div className="seg" role="tablist" aria-label="Payout views">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === "close" && <Close all={all} period={period} setPeriod={setPeriod} go={go} />}
      {tab === "statements" && <Statements all={all} period={period} setPeriod={setPeriod} surgeon={surgeon} setSurgeon={setSurgeon} />}
      {tab === "cases" && <Cases all={all} />}
      {tab === "contracts" && <Contracts all={all} period={period} />}
      {tab === "import" && <Imports all={all} go={go} />}
    </div>
  );
}

/* ---------- export ---------- */

function exportPeriod(data: PracticeData, all: Map<string, Statement>, period: string, surgeonId?: string) {
  const book = data.payouts!;
  const rows: (string | number | undefined)[][] = [["Period", "Surgeon", "Patient", "Account", "DOS", "Payer", "CPT", "Role", "Payment date", "Payment type", "Payment ref", "Collected", "Formula", "Formula name", "Calculation", "Payout", "Contract version", "Note"]];
  for (const prov of data.providers.filter((p) => !surgeonId || p.id === surgeonId)) {
    const s = stmt(all, prov.id, period);
    for (const l of s?.lines ?? []) {
      const c = book.cases.find((x) => x.id === l.caseId);
      const line = c?.lines.find((x) => x.id === l.lineId);
      const pay = book.payments.find((x) => x.id === l.paymentId);
      const role = c ? participants(c).find((w) => w.surgeonId === prov.id)?.role : undefined;
      rows.push([monthLabel(period), prov.name, c?.patientName, c?.account, c ? date(c.dos, { month: "numeric", day: "numeric", year: "numeric" }) : "", c?.payer, line?.cpt, role, pay ? date(pay.at, { month: "numeric", day: "numeric", year: "numeric" }) : "", pay ? KIND_LABEL[pay.kind] : "", pay?.ref, pay?.amount, l.formula, formulaName(l.formula), l.expr, l.amount, l.version ? `v${l.version}` : "", l.note]);
    }
    if (s) rows.push([monthLabel(period), prov.name, "", "", "", "", "", "", "", "", "", "", "", "Payout", "", s.payout, "", s.carryOut ? `Shortfall carried forward ${signed(s.carryOut)}` : ""]);
  }
  download(`payouts-${period}${surgeonId ? `-${data.providers.find((p) => p.id === surgeonId)?.name.split(" ").slice(-1)[0].toLowerCase()}` : ""}.csv`, toCsv(rows));
}

function payrollFile(data: PracticeData, all: Map<string, Statement>, period: string) {
  const rows: (string | number)[][] = [["Employee", "Pay period", "Earning type", "Amount", "Memo"]];
  for (const p of data.providers) { const s = stmt(all, p.id, period); if (s?.payout) rows.push([p.name, monthLabel(period), "Production bonus", s.payout, `Physician payout ${monthLabel(period)}`]); }
  download(`payroll-upload-${period}.csv`, toCsv(rows));
}

/* ---------- close ---------- */

function PeriodPicker({ period, setPeriod }: { period: string; setPeriod: (k: string) => void }) {
  const { data } = useStore();
  const ps = data.payouts!.periods.filter((p) => p.status !== "historical").slice().reverse();
  return (
    <label className="field" style={{ maxWidth: 260 }}>
      <span>Month</span>
      <select value={period} onChange={(e) => setPeriod(e.target.value)}>
        {ps.map((p) => <option key={p.key} value={p.key}>{monthLabel(p.key)} · {STATUS_LABEL[p.status]}</option>)}
      </select>
    </label>
  );
}

function Close({ all, period, setPeriod, go }: { all: Map<string, Statement>; period: string; setPeriod: (k: string) => void; go: (t: Tab, s?: string, k?: string) => void }) {
  const { data, update, toast } = useStore();
  const book = data.payouts!;
  const p = book.periods.find((x) => x.key === period) ?? book.periods[book.periods.length - 1];
  const rows = data.providers.map((prov) => ({ prov, s: stmt(all, prov.id, p.key) }));
  const total = rows.reduce((s, r) => s + (r.s?.payout ?? 0), 0);
  const unmatched = (book.unmatched ?? []).filter((u) => monthKey(u.at) === p.key);
  const approved = Object.keys(p.approvals).length;
  const allIn = approved === data.providers.length;
  const snapOk = p.snapshot ? rows.every((r) => Math.abs((p.snapshot![r.prov.id] ?? 0) - (r.s?.payout ?? 0)) < 0.01) : null;
  const log = book.log.filter((l) => l.period === p.key);
  const now = () => new Date().toISOString();

  const send = () => update((d) => { const x = d.payouts!.periods.find((y) => y.key === p.key)!; x.sentAt = now(); d.payouts!.log.unshift({ at: now(), by: ADMIN, text: `Sent ${monthLabel(p.key)} statements to the surgeons`, period: p.key }); });
  const approve = (id: string) => {
    const name = data.providers.find((x) => x.id === id)!.name;
    update((d) => { const x = d.payouts!.periods.find((y) => y.key === p.key)!; x.approvals[id] = now(); d.payouts!.log.unshift({ at: now(), by: name, text: "Approved their statement", period: p.key }); });
    toast(`${name} approved the ${monthLabel(p.key)} statement`);
  };
  const close = () => {
    update((d) => {
      const x = d.payouts!.periods.find((y) => y.key === p.key)!;
      x.status = "closed"; x.closedAt = now(); x.closedBy = OWNER;
      const pay = new Date(monthStart(addMonths(p.key, 1)).getTime() + 14 * 86400000);
      x.paidOn = (pay.getTime() > Date.now() ? pay : new Date(Date.now() + 5 * 86400000)).toISOString();
      x.snapshot = Object.fromEntries(rows.map((r) => [r.prov.id, r.s?.payout ?? 0]));
      d.payouts!.log.unshift({ at: now(), by: OWNER, text: `Approved and closed ${monthLabel(p.key)}: ${m2(total)} to ${rows.filter((r) => r.s?.payout).length} surgeons`, period: p.key });
      d.bills.unshift({ id: `PHY-${p.key}`, vendor: "Physician payouts (with payroll)", category: "Physician payouts", amount: Math.round(total * 100) / 100, due: x.paidOn, status: "scheduled", memo: `${monthLabel(p.key)} production payouts, ${rows.filter((r) => r.s?.payout).map((r) => `${r.prov.name.split(" ").slice(-1)[0]} ${money(r.s!.payout)}`).join(", ")}`, poMatch: false });
      d.activity.unshift({ at: now(), text: `${monthLabel(p.key)} physician payouts closed: ${money(total)}`, module: "Finance" });
    });
    toast(`${monthLabel(p.key)} closed. ${money(total)} is scheduled with payroll on the 15th.`);
  };

  return (
    <div className="stack s16">
      <div className="row sb wrap" style={{ alignItems: "flex-end" }}>
        <PeriodPicker period={p.key} setPeriod={setPeriod} />
        <span className={`pill ${STATUS_PILL[p.status]}`}>{STATUS_LABEL[p.status]}</span>
      </div>

      <StreamStrip book={book} k={p.key} />

      <div className="card">
        <div className="ch"><h2>{monthLabel(p.key)} by physician</h2><span className="tiny muted">Collected in the month, split and calculated per case and CPT. Open a surgeon for the full statement.</span></div>
        <div className="tw">
          <table className="t resp">
            <thead><tr><th>Physician</th><th className="right">Cases paid</th><th className="right">Collected on their cases</th><th className="right">Production</th><th className="right">Salary draw</th><th className="right">Expenses and fees</th><th className="right">Payout</th><th>Sign-off</th></tr></thead>
            <tbody>
              {rows.map(({ prov, s }) => {
                const draw = s?.lines.filter((l) => l.formula === "F10" || l.formula === "CF").reduce((a, l) => a + l.amount, 0) ?? 0;
                const other = s?.lines.filter((l) => l.formula === "F9" || l.formula === "F11").reduce((a, l) => a + l.amount, 0) ?? 0;
                return (
                  <tr key={prov.id} className="click" onClick={() => go("statements", prov.id, p.key)}>
                    <td><span className="row" style={{ gap: 8 }}><ClinicianAvatar name={prov.name} color={prov.color} size="sm" /><span><span className="b">{prov.name}</span><br /><span className="tiny muted">{book.contracts.find((c) => c.surgeonId === prov.id)?.kind}</span></span></span></td>
                    <td className="right">{s?.cases ?? 0}</td>
                    <td className="right">{money(s?.collected ?? 0)}</td>
                    <td className="right">{money(s?.production ?? 0)}</td>
                    <td className="right nw">{draw ? signed(Math.round(draw)).replace(".00", "") : "—"}</td>
                    <td className="right nw">{other ? signed(Math.round(other)).replace(".00", "") : "—"}</td>
                    <td className="right b">{money(s?.payout ?? 0)}{s?.carryOut ? <div className="tiny warn-t">{signed(Math.round(s.carryOut)).replace(".00", "")} carries forward</div> : null}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {p.approvals[prov.id] ? <span className="pill ok"><Icon name="check" size={12} /> {date(p.approvals[prov.id])}</span>
                        : p.status === "review" && p.sentAt ? <button className="btn sm" onClick={() => approve(prov.id)}>Record approval</button>
                        : <span className="tiny muted">{p.status === "open" ? "Month still open" : "Not sent yet"}</span>}
                    </td>
                  </tr>
                );
              })}
              <tr className="total"><td className="b">All physicians<div className="tiny muted">Shared cases count once</div></td><td /><td className="right b">{money(collectedIn(book, p.key))}</td><td className="right b">{money(rows.reduce((s, r) => s + (r.s?.production ?? 0), 0))}</td><td /><td /><td className="right b">{money(total)}</td><td /></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid g2">
        <div className="card">
          <div className="ch"><h2>Close {monthLabel(p.key)}</h2></div>
          {p.status === "open" && <p className="small muted">This month is still taking payments. Payouts update as each payment posts. It moves to review on the 1st.</p>}
          {p.status === "reconstructed" && <p className="small muted">Rebuilt from the imported history. Differences from what was paid at the time are on Import and history, as true-ups.</p>}
          {(p.status === "review" || p.status === "closed") && (
            <ol className="close-steps">
              <li className={unmatched.length ? "todo" : "done"}><Icon name={unmatched.length ? "alert" : "check"} size={16} /><div><div className="b">Every payment matched to a case</div><div className="tiny muted">{unmatched.length ? `${unmatched.length} payments from the 835 need a case before closing.` : "No unmatched remittances. EOBs that didn't name primary or assistant took the roles from the case."}</div></div></li>
              <li className={p.sentAt ? "done" : "todo"}><Icon name={p.sentAt ? "check" : "clock"} size={16} /><div><div className="b">Statements sent to surgeons</div><div className="tiny muted">{p.sentAt ? `Sent ${date(p.sentAt)} by ${ADMIN}` : "Each surgeon gets their statement with every case, CPT and formula."}</div>{!p.sentAt && <button className="btn sm ink" style={{ marginTop: 8 }} onClick={send}>Send statements</button>}</div></li>
              <li className={allIn ? "done" : "todo"}><Icon name={allIn ? "check" : "user"} size={16} /><div><div className="b">Surgeons signed off</div><div className="tiny muted">{approved} of {data.providers.length}{!allIn && p.sentAt ? `. Waiting on ${data.providers.filter((x) => !p.approvals[x.id]).map((x) => x.name).join(", ")}.` : ""}</div></div></li>
              <li className={p.status === "closed" ? "done" : "todo"}><Icon name={p.status === "closed" ? "lock" : "shield"} size={16} /><div><div className="b">Owner approves and closes</div>
                <div className="tiny muted">{p.status === "closed" ? `Closed by ${p.closedBy} ${date(p.closedAt!)}. Paid with payroll ${date(p.paidOn!)}. The month is locked; late payments land in the open month.` : `${OWNER} approves ${m2(total)}. It goes to Finance as a scheduled payment with payroll.`}</div>
                {p.status === "review" && <button className="btn sm ink" style={{ marginTop: 8 }} disabled={!allIn || !p.sentAt} title={!allIn ? "Every surgeon signs off first" : undefined} onClick={close}>Approve and close</button>}
              </div></li>
            </ol>
          )}
          {snapOk !== null && <p className="small" style={{ marginTop: 10 }}><span className={`pill ${snapOk ? "ok" : "bad"}`}><Icon name={snapOk ? "check" : "alert"} size={12} /> {snapOk ? "Recalculation matches the closed statements" : "Recalculation differs from the closed statements"}</span></p>}
          <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
            <button className="btn sm" onClick={() => exportPeriod(data, all, p.key)}>Export all lines (CSV)</button>
            <button className="btn sm" onClick={() => payrollFile(data, all, p.key)}>Payroll upload file</button>
          </div>
        </div>
        <div className="card">
          <div className="ch"><h2>Audit trail</h2><span className="tiny muted">{monthLabel(p.key)}</span></div>
          {log.length ? <ul className="audit-log">{log.map((l, i) => <li key={i}><span className="tiny muted">{date(l.at, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span><span><span className="b">{l.by}</span> {l.text.charAt(0).toLowerCase() + l.text.slice(1)}</span></li>)}</ul>
            : <p className="small muted">Nothing yet this month. Sending statements, sign-offs and the close are recorded here with who and when.</p>}
        </div>
      </div>
    </div>
  );
}

function StreamStrip({ book, k }: { book: PayoutBook; k: string }) {
  const st = streamTotals(book, k);
  const f = book.facility;
  const sub: Record<Stream, string> = {
    surgery: "Pooled per case, split primary and assistant, less each surgeon's overhead",
    anesthesia: "Paid under the anesthesiologist's contract, less anesthesia overhead",
    facility: f ? `${pctS(f.operatingPct)} kept for the center's costs, the rest by ownership` : "No facility rules set",
  };
  return (
    <div className="card">
      <div className="ch"><h2>Where {monthLabel(k)}&apos;s money came from</h2><span className="tiny muted">Each case can bill three ways, and each has its own payout rules</span></div>
      <div className="streams">
        {(["surgery", "anesthesia", "facility"] as Stream[]).map((x) => (
          <div key={x} className={`stream s-${x}`}>
            <span className="tiny muted b">{x === "surgery" ? "Surgery (professional fee)" : x === "anesthesia" ? "Anesthesia" : `ASC facility fee${f ? `, ${f.name}` : ""}`}</span>
            <b>{money(st[x].collected)}</b>
            <span className="small">{money(st[x].paid)} to physicians · {st[x].cases.size} cases</span>
            <span className="tiny muted">{sub[x]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- statements ---------- */

function Statements({ all, period, setPeriod, surgeon, setSurgeon }: { all: Map<string, Statement>; period: string; setPeriod: (k: string) => void; surgeon: string; setSurgeon: (s: string) => void }) {
  const { data } = useStore();
  const book = data.payouts!;
  const prov = data.providers.find((p) => p.id === surgeon) ?? data.providers[0];
  const s = stmt(all, prov.id, period);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [audit, setAudit] = useState<PayoutLine | null>(null);
  const t = termsAt(book.contracts.find((c) => c.surgeonId === prov.id), monthStart(period).toISOString());
  const p = book.periods.find((x) => x.key === period);
  const caseLines = (s?.lines ?? []).filter((l) => l.caseId && !DEDUCTIONS.includes(l.formula));
  const byCase = new Map<string, PayoutLine[]>();
  for (const l of caseLines) (byCase.get(l.caseId!) ?? byCase.set(l.caseId!, []).get(l.caseId!)!).push(l);
  const groups = [...byCase.entries()].map(([id, ls]) => ({ c: book.cases.find((x) => x.id === id)!, ls, amt: ls.reduce((a, l) => a + l.amount, 0) })).sort((a, b) => b.amt - a.amt);
  const ORDER: FormulaCode[] = ["CF", "F10", "F11", "F9", "F12"];
  const ded = (s?.lines ?? []).filter((l) => DEDUCTIONS.includes(l.formula) || l.formula === "F12").sort((a, b) => ORDER.indexOf(a.formula) - ORDER.indexOf(b.formula) || a.amount - b.amount);
  const byFormula = new Map<FormulaCode, number>();
  for (const l of s?.lines ?? []) byFormula.set(l.formula, (byFormula.get(l.formula) ?? 0) + 1);

  return (
    <div className="stack s16">
      <div className="row sb wrap" style={{ alignItems: "flex-end", gap: 12 }}>
        <div className="seg" aria-label="Surgeon">{data.providers.map((x) => <button key={x.id} className={x.id === prov.id ? "on" : ""} aria-pressed={x.id === prov.id} onClick={() => setSurgeon(x.id)}>{x.name.replace("Dr. ", "Dr. ").split(" ").slice(0, 1).concat(x.name.split(" ").slice(-1)).join(" ")}</button>)}</div>
        <PeriodPicker period={period} setPeriod={setPeriod} />
      </div>
      <div className="card statement">
        <div className="ch">
          <div className="row" style={{ gap: 10 }}><ClinicianAvatar name={prov.name} color={prov.color} /><div><h2 style={{ margin: 0 }}>{prov.name}</h2><div className="tiny muted">{monthLabel(period)} statement · {t?.label} v{t?.version} · {p ? STATUS_LABEL[p.status] : ""}</div></div></div>
          <div className="row noprint" style={{ gap: 8 }}>
            <button className="btn sm" onClick={() => window.print()}>Print</button>
            <button className="btn sm" onClick={() => exportPeriod(data, all, period, prov.id)}>Export CSV</button>
          </div>
        </div>
        <div className="stmt-sum">
          <div><span className="tiny muted">Collected on their cases</span><b>{m2(s?.collected ?? 0)}</b></div>
          <div><span className="tiny muted">Production</span><b>{m2(s?.production ?? 0)}</b></div>
          <div><span className="tiny muted">Draw, expenses and fees</span><b>{signed(s?.deductions ?? 0)}</b></div>
          {s?.carryIn ? <div><span className="tiny muted">Carried from last month</span><b>{signed(s.carryIn)}</b></div> : null}
          <div className="pay"><span className="tiny muted">Payout</span><b>{m2(s?.payout ?? 0)}</b>{s?.carryOut ? <span className="tiny">{signed(s.carryOut)} carries forward</span> : null}</div>
        </div>
        {(byFormula.has("F13") || byFormula.has("F14")) && (
          <div className="row wrap small" style={{ gap: 14, marginTop: 10 }}>
            <span className="muted">Production by source:</span>
            {(["surgery", "anesthesia", "facility"] as Stream[]).map((x) => { const v = caseLines.filter((l) => STREAM_FORMULAS[x].includes(l.formula)).reduce((a, l) => a + l.amount, 0); return v ? <span key={x}><span className={`dot s-${x}`} /> {x === "facility" ? "ASC distributions" : STREAM_LABEL[x]} <b>{m2(v)}</b></span> : null; })}
          </div>
        )}
        <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
          {[...byFormula.entries()].sort().map(([f, n]) => <span key={f} className="pill" title={f === "CF" ? formulaName(f) : FORMULAS[f].calc}><b>{f}</b> {formulaName(f)} · {n}</span>)}
        </div>
      </div>

      <div className="card">
        <div className="ch"><h2>By patient and CPT</h2><span className="tiny muted">{groups.length} cases paid in {monthLabel(period)}. Select a line for its audit trail.</span></div>
        {groups.length === 0 && <p className="small muted">No payments on {prov.name}&apos;s cases this month.</p>}
        <div className="tw">
          <table className="t stmt-t">
            <thead><tr><th>Patient and case</th><th>CPT</th><th>Payment</th><th className="right">Collected</th><th>Formula</th><th className="right">To {prov.name.split(" ").slice(-1)[0]}</th></tr></thead>
            <tbody>
              {groups.map(({ c, ls, amt }, gi) => {
                const role = participants(c).find((w) => w.surgeonId === prov.id)?.role;
                const anes = ls.some((l) => l.formula === "F13");
                const fac = ls.some((l) => l.formula === "F14");
                const isOpen = open[c.id] ?? gi < 3;
                return (
                  <Fragment key={c.id}>
                    <tr className="grp click" onClick={() => setOpen((o) => ({ ...o, [c.id]: !isOpen }))} aria-expanded={isOpen}>
                      <td colSpan={5}>
                        <span className="row wrap" style={{ gap: 8 }}>
                          <Icon name="chevron" size={12} className={isOpen ? "ico rot" : "ico"} />
                          <span className="b">{c.patientName}</span>
                          <span className="tiny muted">{c.procedure} · {date(c.dos)} · {c.payer}</span>
                          {role && <span className={`pill ${role === "assistant" ? "peri" : ""}`}>{role === "assistant" ? "Assistant" : "Primary"}</span>}
                          {anes && <span className="pill s-anesthesia">Anesthesia</span>}
                          {fac && <span className="pill s-facility">ASC owner</span>}
                          {c.idr && <span className="pill warn">IDR {c.idr.status === "won" ? "won" : c.idr.status === "lost" ? "lost" : "open"}</span>}
                        </span>
                      </td>
                      <td className="right b">{m2(amt)}</td>
                    </tr>
                    {isOpen && ls.map((l) => {
                      const pay = book.payments.find((x) => x.id === l.paymentId);
                      const cl = c.lines.find((x) => x.id === l.lineId);
                      return (
                        <tr key={l.id} className="click sub" onClick={() => setAudit(l)}>
                          <td className="tiny muted">{cl?.desc}</td>
                          <td>{cl?.cpt}{cl?.mod ? `-${cl.mod}` : ""}</td>
                          <td className="tiny">{pay ? `${date(pay.at)} · ${KIND_LABEL[pay.kind]}` : ""}</td>
                          <td className="right">{pay ? signed(pay.amount) : ""}</td>
                          <td><span className="pill" title={formulaName(l.formula)}><b>{l.formula}</b></span> <span className="tiny muted">{l.expr}</span></td>
                          <td className="right">{signed(l.amount)}</td>
                        </tr>
                      );
                    })}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="ch"><h2>Draw, expenses, fees and adjustments</h2><span className="tiny muted">Owed back from production under the contract</span></div>
        {ded.length === 0 ? <p className="small muted">None this month.</p> : (
          <table className="t resp">
            <thead><tr><th>Item</th><th>Formula</th><th>Detail</th><th className="right">Amount</th></tr></thead>
            <tbody>{ded.map((l) => <tr key={l.id} className="click" onClick={() => setAudit(l)}><td>{l.formula === "F11" ? l.note?.split(".")[0] : formulaName(l.formula)}</td><td><span className="pill"><b>{l.formula}</b></span></td><td className="tiny muted">{l.formula === "F11" ? `Paid by the practice ${date(l.at)}` : l.note ?? l.expr}</td><td className="right">{signed(l.amount)}</td></tr>)}</tbody>
          </table>
        )}
      </div>
      {audit && <AuditDrawer line={audit} onClose={() => setAudit(null)} />}
    </div>
  );
}

function AuditDrawer({ line, onClose }: { line: PayoutLine; onClose: () => void }) {
  const { data } = useStore();
  const book = data.payouts!;
  const prov = data.providers.find((p) => p.id === line.surgeonId)!;
  const fac = book.facility;
  const c = book.cases.find((x) => x.id === line.caseId);
  const cl = c?.lines.find((x) => x.id === line.lineId);
  const pay = book.payments.find((x) => x.id === line.paymentId);
  const con = book.contracts.find((x) => x.surgeonId === line.surgeonId);
  const t = con?.versions.find((v) => v.version === line.version);
  const per = book.periods.find((p) => p.key === line.period);
  const who = c ? participants(c) : [];
  const events: [string, string][] = [];
  if (c) {
    const an = c.lines.find((l) => streamOf(l) === "anesthesia");
    const fl = c.lines.find((l) => streamOf(l) === "facility");
    events.push([c.dos, `Surgery at ${c.facility}: ${who.map((w) => `${data.providers.find((p) => p.id === w.surgeonId)?.name} (${w.role})`).join(", ")}${an ? `, anesthesia by ${payeeName(data, an.surgeonId)}` : ""}${fl ? ", facility fee billed by the center" : ""}. Roles from the claim in the EMR.`]);
  }
  if (c?.idr) {
    events.push([c.idr.openedAt, `Open negotiation started, ${c.idr.ref}. From here the case splits ${pctS(t?.idrSplit.primary ?? 0.8333)} and ${pctS(t?.idrSplit.assistant ?? 0.1667)}.`]);
    if (c.idr.filedAt) events.push([c.idr.filedAt, "Filed for IDR"]);
    if (c.idr.decidedAt) events.push([c.idr.decidedAt, c.idr.status === "won" ? `IDR entity chose the practice's offer${c.idr.award ? ` of ${money(c.idr.award)}` : ""}` : "IDR entity chose the payer's offer"]);
  }
  if (pay) events.push([pay.at, `${KIND_LABEL[pay.kind]} payment ${signed(pay.amount)} posted (${pay.via}${pay.by ? `, ${pay.by}` : ""}), ${pay.ref}`]);
  events.push([line.at, `Calculated with ${line.formula} under ${t ? `${t.label} v${t.version}` : "the contract"}: ${signed(line.amount)}`]);
  if (per?.sentAt) events.push([per.sentAt, `On the ${monthLabel(per.key)} statement sent to ${prov.name}`]);
  if (per?.approvals[prov.id]) events.push([per.approvals[prov.id], `${prov.name} approved the statement`]);
  if (per?.closedAt) events.push([per.closedAt, `Month closed by ${per.closedBy}. Locked.`]);
  events.sort((a, b) => a[0].localeCompare(b[0]));
  return (
    <Drawer title={`${line.formula} · ${formulaName(line.formula)}`} onClose={onClose}>
      <div className="stack s16">
        <div className="audit-calc">
          <div className="tiny muted">{line.formula === "CF" ? formulaName("CF") : FORMULAS[line.formula].calc}</div>
          <div className="calc">{line.expr} = <b>{signed(line.amount)}</b></div>
          {line.note && <div className="tiny muted">{line.note}</div>}
        </div>
        <dl className="kv">
          <div><dt>Paid to</dt><dd>{prov.name}{line.formula === "F14" && fac ? `, ${pctS(fac.owners.find((o) => o.id === prov.id)?.pct ?? 0)} owner of ${fac.name}` : ""}</dd></div>
          <div><dt>Month</dt><dd>{monthLabel(line.period)}{per ? ` · ${STATUS_LABEL[per.status]}` : ""}</dd></div>
          {c && <><div><dt>Patient</dt><dd>{c.patientName} · {c.account}</dd></div><div><dt>Date of service</dt><dd>{date(c.dos, { month: "short", day: "numeric", year: "numeric" })}</dd></div>
            <div><dt>Procedure</dt><dd>{c.procedure}</dd></div><div><dt>Payer</dt><dd>{c.payer}</dd></div></>}
          {cl && <div><dt>CPT line</dt><dd>{cl.cpt}{cl.mod ? `-${cl.mod}` : ""} {cl.desc}, billed {money(cl.billed)}</dd></div>}
          {pay && <div><dt>Payment</dt><dd>{signed(pay.amount)}, {KIND_LABEL[pay.kind]}, {date(pay.at)}</dd></div>}
          {pay && <div className="span2"><dt>Source</dt><dd>{pay.via} · {pay.ref}</dd></div>}
          {line.formula === "F14" && fac && <div className="span2"><dt>Facility rules</dt><dd>{fac.name}: {pctS(fac.operatingPct)} operating costs, distributions by ownership</dd></div>}
          {t && line.formula !== "F14" && <div className="span2"><dt>Contract</dt><dd>{t.label}, version {t.version}, effective {date(t.effective, { month: "short", day: "numeric", year: "numeric" })}</dd></div>}
        </dl>
        {t && line.formula !== "F14" && <div><div className="tiny muted b" style={{ marginBottom: 4 }}>Terms in force</div><ul className="small terms">{describeTerms(t).map((x) => <li key={x}>{x}</li>)}</ul></div>}
        {c && pay && (() => {
          const split = linesForPayment(book, pay);
          if (split.length < 2) return null;
          return (
            <div>
              <div className="tiny muted b" style={{ marginBottom: 4 }}>This payment, {cl && streamOf(cl) === "facility" ? "distributed to the center's owners" : "split across the case"}</div>
              <table className="t mini"><tbody>{split.map((x) => <tr key={x.id} className={x.surgeonId === line.surgeonId ? "b" : ""}><td>{payeeName(data, x.surgeonId)}</td><td><span className="pill"><b>{x.formula}</b></span></td><td className="tiny">{x.expr}</td><td className="right">{signed(x.amount)}</td></tr>)}</tbody></table>
              {cl && streamOf(cl) === "facility" && fac && <p className="tiny muted" style={{ marginTop: 6 }}>The center keeps {signed(Math.round(pay.amount * fac.operatingPct * 100) / 100)} for its costs. {fac.otherOwners} is paid outside these statements.</p>}
            </div>
          );
        })()}
        <div>
          <div className="tiny muted b" style={{ marginBottom: 4 }}>History</div>
          <ul className="audit-log">{events.map(([at, text], i) => <li key={i}><span className="tiny muted">{date(at, { month: "short", day: "numeric", year: "numeric" })}</span><span>{text}</span></li>)}</ul>
        </div>
      </div>
    </Drawer>
  );
}

/* ---------- cases ---------- */

function Cases({ all }: { all: Map<string, Statement> }) {
  const { data } = useStore();
  const book = data.payouts!;
  const [posting, setPosting] = useState<PayCase | null>(null);
  const [sel, setSel] = useState<PayCase | null>(null);
  const [filter, setFilter] = useState<"all" | "idr" | "waiting" | "imported">("all");
  const [q, setQ] = useState("");
  const waiting = waitingOnPayment(book).sort((a, b) => a.dos.localeCompare(b.dos));
  const paidOn = (c: PayCase) => book.payments.filter((p) => p.caseId === c.id).reduce((s, p) => s + p.amount, 0);
  const rows = book.cases
    .filter((c) => filter === "all" ? true : filter === "idr" ? !!c.idr : filter === "waiting" ? waiting.includes(c) : c.source === "import")
    .filter((c) => !q || `${c.patientName} ${c.account} ${c.procedure} ${c.payer} ${c.lines.map((l) => l.cpt).join(" ")}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.dos.localeCompare(a.dos)).slice(0, 80);
  const um = book.unmatched ?? [];
  void all;
  return (
    <div className="stack s16">
      {um.length > 0 && <Unmatched />}
      <div className="card">
        <div className="ch"><h2>Waiting on payment</h2><span className="tiny muted">{waiting.length} cases. Nobody is paid on a case until money comes in. ERAs post on their own; post a check or wire here.</span></div>
        <div className="tw">
          <table className="t resp">
            <thead><tr><th>Patient</th><th>Surgery</th><th>Surgeons</th><th>Payer</th><th className="right">Billed</th><th /></tr></thead>
            <tbody>{waiting.slice(0, 8).map((c) => (
              <tr key={c.id}>
                <td className="b">{c.patientName}</td>
                <td>{c.procedure}<div className="tiny muted">{date(c.dos)} · {c.facility}</div></td>
                <td className="tiny">{participants(c).map((w) => `${data.providers.find((p) => p.id === w.surgeonId)?.name.split(" ").slice(-1)[0]} (${w.role})`).join(", ")}</td>
                <td className="tiny">{c.payer}</td>
                <td className="right">{money(c.lines.reduce((s, l) => s + l.billed, 0))}</td>
                <td className="right"><button className="btn sm" onClick={() => setPosting(c)}>Post payment</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
      <div className="card">
        <div className="ch">
          <h2>All cases</h2>
          <div className="row wrap" style={{ gap: 8 }}>
            <input type="search" placeholder="Patient, account, CPT" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search cases" />
            <div className="seg">{([["all", "All"], ["idr", "IDR"], ["waiting", "Unpaid"], ["imported", "Imported"]] as const).map(([k, l]) => <button key={k} className={filter === k ? "on" : ""} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}</div>
          </div>
        </div>
        <div className="tw">
          <table className="t resp">
            <thead><tr><th>Patient</th><th>Date</th><th>Procedure and CPTs</th><th>Surgeons</th><th>IDR</th><th className="right">Billed</th><th className="right">Collected</th></tr></thead>
            <tbody>{rows.map((c) => (
              <tr key={c.id} className="click" onClick={() => setSel(c)}>
                <td className="b">{c.patientName}<div className="tiny muted">{c.account}</div></td>
                <td>{date(c.dos, { month: "short", day: "numeric", year: "2-digit" })}</td>
                <td>{c.procedure}<div className="tiny muted">{[...new Set(c.lines.map((l) => l.cpt))].join(", ")}</div></td>
                <td className="tiny">{participants(c).map((w) => `${data.providers.find((p) => p.id === w.surgeonId)?.name.split(" ").slice(-1)[0]}${w.role === "assistant" ? " (asst)" : ""}`).join(", ")}</td>
                <td>{c.idr ? <span className={`pill ${c.idr.status === "won" ? "ok" : c.idr.status === "lost" ? "bad" : "warn"}`}>{c.idr.status === "negotiation" ? "Negotiating" : c.idr.status === "filed" ? "Filed" : c.idr.status === "won" ? "Won" : "Lost"}</span> : <span className="tiny muted">—</span>}</td>
                <td className="right">{money(c.lines.reduce((s, l) => s + l.billed, 0))}</td>
                <td className="right">{money(paidOn(c))}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {rows.length === 80 && <p className="tiny muted">Showing the 80 most recent. Search to find older cases.</p>}
      </div>
      {posting && <PostPayment c={posting} onClose={() => setPosting(null)} />}
      {sel && <CaseDrawer c={sel} onClose={() => setSel(null)} />}
    </div>
  );
}

function CaseDrawer({ c, onClose }: { c: PayCase; onClose: () => void }) {
  const { data } = useStore();
  const book = data.payouts!;
  const pays = book.payments.filter((p) => p.caseId === c.id).sort((a, b) => a.at.localeCompare(b.at));
  const idx = new Map([[c.id, c]]);
  const byS = new Map<string, number>();
  for (const p of pays) for (const l of linesForPayment(book, p, idx)) byS.set(l.surgeonId, (byS.get(l.surgeonId) ?? 0) + l.amount);
  return (
    <Drawer title={`${c.patientName} · ${c.procedure}`} onClose={onClose}>
      <div className="stack s16">
        <dl className="kv">
          <div><dt>Date of service</dt><dd>{date(c.dos, { month: "short", day: "numeric", year: "numeric" })}</dd></div>
          <div><dt>Account</dt><dd>{c.account}</dd></div>
          <div><dt>Payer</dt><dd>{c.payer}</dd></div>
          <div><dt>Facility</dt><dd>{c.facility || "—"}</dd></div>
          {c.idr && <div className="span2"><dt>IDR</dt><dd>{c.idr.ref}: {c.idr.status === "negotiation" ? "open negotiation" : c.idr.status}{c.idr.award ? `, awarded ${money(c.idr.award)}` : ""}{c.idr.decidedAt ? ` on ${date(c.idr.decidedAt)}` : ""}</dd></div>}
        </dl>
        <div><div className="tiny muted b" style={{ marginBottom: 4 }}>Claim lines</div>
          <table className="t mini"><tbody>{c.lines.map((l) => <tr key={l.id}><td>{l.cpt}{l.mod ? `-${l.mod}` : ""}</td><td className="tiny">{l.desc}</td><td className="tiny">{lineWho(data, l)}</td><td className="right">{money(l.billed)}</td></tr>)}</tbody></table>
        </div>
        <div><div className="tiny muted b" style={{ marginBottom: 4 }}>Payments</div>
          {pays.length ? <table className="t mini"><tbody>{pays.map((p) => <tr key={p.id}><td>{date(p.at)}</td><td>{KIND_LABEL[p.kind]}</td><td className="tiny muted">{c.lines.find((l) => l.id === p.lineId)?.cpt} · {p.ref}</td><td className="right">{signed(p.amount)}</td></tr>)}</tbody></table> : <p className="small muted">No payments yet.</p>}
        </div>
        <div><div className="tiny muted b" style={{ marginBottom: 4 }}>Paid out on this case</div>
          <table className="t mini"><tbody>{[...byS.entries()].map(([s, v]) => <tr key={s}><td>{data.providers.find((p) => p.id === s)?.name}</td><td className="right">{signed(Math.round(v * 100) / 100)}</td></tr>)}</tbody></table>
        </div>
      </div>
    </Drawer>
  );
}

function PostPayment({ c, onClose }: { c: PayCase; onClose: () => void }) {
  const { data, update, toast } = useStore();
  const book = data.payouts!;
  const unpaid = c.lines.filter((l) => !book.payments.some((p) => p.lineId === l.id && p.kind === "initial"));
  const [lineId, setLineId] = useState(unpaid[0]?.id ?? c.lines[0].id);
  const line = c.lines.find((l) => l.id === lineId)!;
  const [amount, setAmount] = useState(String(expectedPayment(book, c, line)));
  const [kind, setKind] = useState<PayKind>("initial");
  const [ref, setRef] = useState("");
  useEffect(() => { setAmount(String(expectedPayment(book, c, c.lines.find((l) => l.id === lineId)!))); }, [lineId]); // eslint-disable-line react-hooks/exhaustive-deps
  const amt = Number(amount.replace(/[$,]/g, "")) || 0;
  const preview = linesForPayment(book, { id: "preview", caseId: c.id, lineId, at: new Date().toISOString(), amount: kind === "refund" ? -Math.abs(amt) : amt, kind, ref, via: "Posted by hand" });
  const post = () => {
    const id = `pp${Date.now().toString(36)}`;
    update((d) => {
      d.payouts!.payments.push({ id, caseId: c.id, lineId, at: new Date().toISOString(), amount: kind === "refund" ? -Math.abs(amt) : amt, kind, ref: ref || "Check", via: "Posted by hand", by: ADMIN });
      d.payouts!.log.unshift({ at: new Date().toISOString(), by: ADMIN, text: `Posted ${money(amt)} on ${c.patientName}, CPT ${line.cpt}. Payouts calculated.`, period: monthKey(new Date()), caseId: c.id });
    });
    toast(`Posted. ${preview.map((l) => `${data.providers.find((p) => p.id === l.surgeonId)?.name.split(" ").slice(-1)[0]} ${signed(l.amount)} (${l.formula})`).join(", ")}`);
    onClose();
  };
  return (
    <Modal title={`Post a payment: ${c.patientName}`} onClose={onClose}>
      <div className="stack s12">
        <label className="field"><span>Claim line</span>
          <select value={lineId} onChange={(e) => setLineId(e.target.value)}>{c.lines.map((l) => <option key={l.id} value={l.id}>{l.cpt}{l.mod ? `-${l.mod}` : ""} {l.desc} · {lineWho(data, l)} · billed {money(l.billed)}</option>)}</select>
        </label>
        <div className="grid g2">
          <label className="field"><span>Amount</span><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          <label className="field"><span>Type</span><select value={kind} onChange={(e) => setKind(e.target.value as PayKind)}>{(Object.keys(KIND_LABEL) as PayKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></label>
        </div>
        <label className="field"><span>Check, EFT or EOB reference</span><input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. Check 40418" /></label>
        <div className="audit-calc">
          <div className="tiny muted">Calculated the moment it posts</div>
          {preview.map((l) => <div key={l.id} className="row sb small"><span>{payeeName(data, l.surgeonId)} · <b>{l.formula}</b> <span className="muted">{l.expr}</span></span><b>{signed(l.amount)}</b></div>)}
        </div>
        <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}><button className="btn" onClick={onClose}>Cancel</button><button className="btn ink" disabled={!amt} onClick={post}>Post and calculate</button></div>
      </div>
    </Modal>
  );
}

function Unmatched() {
  const { data, update, toast } = useStore();
  const book = data.payouts!;
  const um = book.unmatched ?? [];
  const [pick, setPick] = useState<Record<string, string>>({});
  const options = book.cases.filter((c) => c.source === "arrow" || c.source === "import").slice(-200).sort((a, b) => a.patientName.localeCompare(b.patientName));
  const assign = (id: string) => {
    const u = um.find((x) => x.id === id)!; const c = book.cases.find((x) => x.id === pick[id]);
    if (!c) return;
    const l = c.lines.find((x) => x.cpt === u.cpt && x.role === "primary") ?? c.lines[0];
    update((d) => {
      d.payouts!.unmatched = (d.payouts!.unmatched ?? []).filter((x) => x.id !== id);
      d.payouts!.payments.push({ id: `pm${Date.now().toString(36)}`, caseId: c.id, lineId: l.id, at: u.at, amount: u.amount, kind: u.amount < 0 ? "refund" : "initial", ref: u.ref, via: "835 file", by: ADMIN });
      d.payouts!.log.unshift({ at: new Date().toISOString(), by: ADMIN, text: `Matched claim ${u.claim} from the 835 to ${c.patientName}`, period: monthKey(u.at), caseId: c.id });
    });
    toast(`Matched to ${c.patientName}. Payouts calculated.`);
  };
  return (
    <div className="card attn">
      <div className="ch"><h2>Payments that need a case</h2><span className="tiny muted">From an 835 or EOB sheet, with no matching account. Pick the case; roles come from the case.</span></div>
      <table className="t resp">
        <thead><tr><th>Claim</th><th>Patient</th><th>CPT</th><th className="right">Amount</th><th>Case</th><th /></tr></thead>
        <tbody>{um.map((u) => (
          <tr key={u.id}>
            <td>{u.claim}<div className="tiny muted">{u.payer} · {date(u.at)}</div></td><td>{u.patient}</td><td>{u.cpt}</td><td className="right">{signed(u.amount)}</td>
            <td><select value={pick[u.id] ?? ""} onChange={(e) => setPick((p) => ({ ...p, [u.id]: e.target.value }))} aria-label={`Case for claim ${u.claim}`}><option value="">Choose a case</option>{options.filter((c) => c.lines.some((l) => l.cpt === u.cpt)).map((c) => <option key={c.id} value={c.id}>{c.patientName} · {date(c.dos)} · {c.account}</option>)}</select></td>
            <td className="right"><button className="btn sm" disabled={!pick[u.id]} onClick={() => assign(u.id)}>Match</button></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

/* ---------- contracts ---------- */

function Contracts({ all, period }: { all: Map<string, Statement>; period: string }) {
  const { data } = useStore();
  const book = data.payouts!;
  const [edit, setEdit] = useState<string | null>(null);
  const [expense, setExpense] = useState(false);
  const [facEdit, setFacEdit] = useState(false);
  const fac = book.facility;
  const anesDocs = book.contracts.filter((c) => c.versions.some((v) => v.anesthesiaPct !== undefined));
  const used = new Map<string, Set<string>>();
  for (const p of data.providers) for (const l of stmt(all, p.id, period)?.lines ?? []) (used.get(l.formula) ?? used.set(l.formula, new Set()).get(l.formula)!).add(p.id);
  const openKey = book.periods.find((p) => p.status === "open")?.key ?? monthKey(new Date());
  const exps = book.expenses.filter((e) => monthKey(e.at) === openKey);
  return (
    <div className="stack s16">
      <div className="card">
        <div className="ch"><h2>How each case&apos;s money divides</h2><span className="tiny muted">At the group&apos;s own surgery center a case bills three ways. Each pays out under its own rules.</span></div>
        <div className="streams">
          <div className="stream s-surgery">
            <span className="tiny muted b">1 · Surgery, the professional fee</span>
            <span className="small">Pooled per case. Shared cases {pctS(0.8)} primary and {pctS(0.2)} assistant, IDR cases {pctS(0.8333)} and {pctS(0.1667)}, then each surgeon&apos;s own overhead. Formulas F1 to F8.</span>
          </div>
          <div className="stream s-anesthesia">
            <span className="tiny muted b">2 · Anesthesia</span>
            <span className="small">{anesDocs.length ? anesDocs.map((c) => { const t = termsAt(c, new Date().toISOString())!; return `${payeeName(data, c.surgeonId)}: collections less ${pctS(t.anesthesiaPct ?? t.overheadPct)} anesthesia overhead`; }).join(". ") : "No anesthesiologist on contract"}. Not pooled with the surgeons. Formula F13.</span>
          </div>
          <div className="stream s-facility">
            <span className="tiny muted b">3 · ASC facility fee{fac ? `, ${fac.name}` : ""}</span>
            {fac ? <>
              <span className="small">The center keeps {pctS(fac.operatingPct)} for its costs (staff, implants, supplies, rent). The rest goes to owners: {fac.owners.map((o) => `${payeeName(data, o.id).split(" ").slice(-1)[0]} ${pctS(o.pct)}`).join(", ")}. {fac.otherOwners} is paid outside these statements. Formula F14.</span>
              <button className="btn sm" style={{ alignSelf: "flex-start", marginTop: 6 }} onClick={() => setFacEdit(true)}>Edit facility rules</button>
            </> : <span className="small muted">No facility rules set.</span>}
          </div>
        </div>
        <p className="tiny muted" style={{ marginTop: 10 }}>Hospital cases bill only the surgeons&apos; fee; the hospital bills anesthesia and the facility itself.</p>
      </div>

      <div className="grid g2 contracts">
        {data.providers.map((prov) => {
          const con = book.contracts.find((c) => c.surgeonId === prov.id);
          const vs = [...(con?.versions ?? [])].sort((a, b) => b.version - a.version);
          const cur = termsAt(con, new Date().toISOString());
          return (
            <div key={prov.id} className="card">
              <div className="ch">
                <div className="row" style={{ gap: 10 }}><ClinicianAvatar name={prov.name} color={prov.color} /><div><h3 style={{ margin: 0 }}>{prov.name}</h3><div className="tiny muted">{con?.kind}</div></div></div>
                <button className="btn sm" onClick={() => setEdit(prov.id)}>Edit terms</button>
              </div>
              {cur && <ul className="small terms">{describeTerms(cur).map((x) => <li key={x}>{x}</li>)}</ul>}
              <div className="tiny muted" style={{ marginTop: 8 }}>{vs.map((v) => `v${v.version} ${v.label}, from ${date(v.effective, { month: "short", year: "numeric" })}`).join(" · ")}</div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="ch"><h2>The formulas</h2><span className="tiny muted">Every payout line names one. Used in {monthLabel(period)}:</span></div>
        <table className="t resp">
          <thead><tr><th>Code</th><th>Formula</th><th>Calculation</th><th>Used by</th></tr></thead>
          <tbody>{(Object.keys(FORMULAS) as (keyof typeof FORMULAS)[]).map((f) => (
            <tr key={f}><td><span className="pill"><b>{f}</b></span></td><td className="b">{FORMULAS[f].name}</td><td className="tiny">{FORMULAS[f].calc}</td>
              <td className="tiny muted">{[...(used.get(f) ?? [])].map((id) => data.providers.find((p) => p.id === id)?.name.split(" ").slice(-1)[0]).join(", ") || "—"}</td></tr>
          ))}</tbody>
        </table>
      </div>

      <div className="card">
        <div className="ch"><h2>Expenses paid for surgeons, {monthLabel(openKey)}</h2><button className="btn sm" onClick={() => setExpense(true)}><Icon name="plus" /> Add expense</button></div>
        <table className="t resp">
          <thead><tr><th>Surgeon</th><th>Expense</th><th>Date</th><th className="right">Amount</th></tr></thead>
          <tbody>{exps.sort((a, b) => a.surgeonId.localeCompare(b.surgeonId) || b.amount - a.amount).map((e) => <tr key={e.id}><td>{data.providers.find((p) => p.id === e.surgeonId)?.name}</td><td>{e.category}{e.memo ? <span className="tiny muted"> · {e.memo}</span> : null}</td><td>{date(e.at)}</td><td className="right">{m2(e.amount)}</td></tr>)}</tbody>
        </table>
      </div>
      {edit && <EditTerms surgeonId={edit} onClose={() => setEdit(null)} />}
      {expense && <AddExpense onClose={() => setExpense(false)} />}
      {facEdit && fac && <EditFacility fac={fac} onClose={() => setFacEdit(false)} />}
    </div>
  );
}

function EditFacility({ fac, onClose }: { fac: FacilityRules; onClose: () => void }) {
  const { data, update, toast } = useStore();
  const openKey = data.payouts!.periods.find((p) => p.status === "open")?.key ?? monthKey(new Date());
  const [op, setOp] = useState(String(Math.round(fac.operatingPct * 10000) / 100));
  const [own, setOwn] = useState<Record<string, string>>(Object.fromEntries(data.providers.map((p) => [p.id, String(Math.round((fac.owners.find((o) => o.id === p.id)?.pct ?? 0) * 10000) / 100)])));
  const [other, setOther] = useState(fac.otherOwners);
  const total = Object.values(own).reduce((a, v) => a + (Number(v) || 0), 0);
  const save = () => {
    update((d) => {
      d.payouts!.facility = { ...fac, effective: monthStart(openKey).toISOString(), operatingPct: Number(op) / 100, owners: Object.entries(own).filter(([, v]) => Number(v) > 0).map(([id, v]) => ({ id, pct: Number(v) / 100 })), otherOwners: other };
      d.payouts!.log.unshift({ at: new Date().toISOString(), by: OWNER, text: `Changed ${fac.name} facility rules: ${op}% operating costs, ownership ${Object.entries(own).filter(([, v]) => Number(v) > 0).map(([id, v]) => `${payeeName(data, id).split(" ").slice(-1)[0]} ${v}%`).join(", ")}`, period: openKey });
    });
    toast("Facility rules saved. Payouts recalculated.");
    onClose();
  };
  return (
    <Modal title={`${fac.name}: facility fee rules`} onClose={onClose}>
      <div className="stack s12">
        <p className="small muted">The facility fee pays the center&apos;s costs first, then goes to the owners by their share of the center.</p>
        <label className="field" style={{ maxWidth: 220 }}><span>Kept for operating costs %</span><input inputMode="decimal" value={op} onChange={(e) => setOp(e.target.value)} /></label>
        <div className="grid g3">{data.providers.map((p) => <label key={p.id} className="field"><span>{p.name} owns %</span><input inputMode="decimal" value={own[p.id]} onChange={(e) => setOwn((o) => ({ ...o, [p.id]: e.target.value }))} /></label>)}</div>
        <label className="field"><span>Other owners, paid outside these statements</span><input value={other} onChange={(e) => setOther(e.target.value)} /></label>
        <p className={`small ${total > 100 ? "warn-t" : "muted"}`}>Physician owners total {Math.round(total * 100) / 100}%{total > 100 ? ". That's over 100%." : `. ${Math.round((100 - total) * 100) / 100}% is with other owners.`}</p>
        <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}><button className="btn" onClick={onClose}>Cancel</button><button className="btn ink" disabled={total > 100} onClick={save}>Save</button></div>
      </div>
    </Modal>
  );
}

function EditTerms({ surgeonId, onClose }: { surgeonId: string; onClose: () => void }) {
  const { data, update, toast } = useStore();
  const book = data.payouts!;
  const con = book.contracts.find((c) => c.surgeonId === surgeonId)!;
  const cur = [...con.versions].sort((a, b) => b.version - a.version)[0];
  const openKey = book.periods.find((p) => p.status === "open")?.key ?? monthKey(new Date());
  const [f, setF] = useState({ oh: String(cur.overheadPct * 100), sp: String(cur.split.primary * 100), isp: String(Math.round(cur.idrSplit.primary * 10000) / 100), draw: String(cur.annualDraw), fee: String(cur.idrFeeShare * 100), exp: cur.expenseOffset, cpt: cur.cpt.map((c) => `${c.code} ${c.overheadPct * 100}`).join(", "), label: cur.label });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const prov = data.providers.find((p) => p.id === surgeonId)!;
  const save = () => {
    const sp = Number(f.sp) / 100, isp = Number(f.isp) / 100;
    const t: Terms = {
      version: cur.version + 1, effective: monthStart(openKey).toISOString(), label: f.label || cur.label,
      overheadPct: Number(f.oh) / 100, split: { primary: sp, assistant: Math.round((1 - sp) * 10000) / 10000 }, idrSplit: { primary: isp, assistant: Math.round((1 - isp) * 10000) / 10000 },
      cpt: f.cpt.split(",").map((x) => x.trim().split(/\s+/)).filter((x) => /^\d{5}$/.test(x[0]) && x[1]).map(([code, oh]) => ({ code, overheadPct: Number(oh.replace("%", "")) / 100 })),
      idrFeeShare: Number(f.fee) / 100, annualDraw: Number(f.draw.replace(/[$,]/g, "")) || 0, expenseOffset: f.exp,
      ...(cur.anesthesiaPct !== undefined ? { anesthesiaPct: Number(f.oh) / 100 } : {}),
    };
    update((d) => {
      d.payouts!.contracts.find((c) => c.surgeonId === surgeonId)!.versions.push(t);
      d.payouts!.log.unshift({ at: new Date().toISOString(), by: OWNER, text: `Changed ${prov.name}'s contract (v${t.version}, from ${monthLabel(openKey)}). ${monthLabel(openKey)} recalculated; closed months unchanged.`, period: openKey });
    });
    toast(`Saved as version ${t.version}, effective ${monthLabel(openKey)}. Open-month payouts recalculated.`);
    onClose();
  };
  return (
    <Modal title={`${prov.name}: contract terms`} onClose={onClose}>
      <div className="stack s12">
        <p className="small muted">Saves as version {cur.version + 1}, effective {monthLabel(openKey)}. Closed months keep the terms they were paid under.</p>
        <label className="field"><span>Agreement name</span><input value={f.label} onChange={set("label")} /></label>
        <div className="grid g3">
          <label className="field"><span>{cur.anesthesiaPct !== undefined ? "Anesthesia overhead %" : "Overhead %"}</span><input inputMode="decimal" value={f.oh} onChange={set("oh")} /></label>
          <label className="field"><span>Shared case, primary %</span><input inputMode="decimal" value={f.sp} onChange={set("sp")} /></label>
          <label className="field"><span>IDR case, primary %</span><input inputMode="decimal" value={f.isp} onChange={set("isp")} /></label>
          <label className="field"><span>Salary draw a year</span><input inputMode="decimal" value={f.draw} onChange={set("draw")} /></label>
          <label className="field"><span>Share of IDR fees %</span><input inputMode="decimal" value={f.fee} onChange={set("fee")} /></label>
          <label className="field row" style={{ alignItems: "center", gap: 8, flexDirection: "row", marginTop: 22 }}><input type="checkbox" checked={f.exp} onChange={set("exp")} /> <span>Owes back expenses</span></label>
        </div>
        <label className="field"><span>CPTs with their own overhead % (code and %, comma separated)</span><input value={f.cpt} onChange={set("cpt")} placeholder="20930 60, 22853 50" /></label>
        <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}><button className="btn" onClick={onClose}>Cancel</button><button className="btn ink" onClick={save}>Save new version</button></div>
      </div>
    </Modal>
  );
}

function AddExpense({ onClose }: { onClose: () => void }) {
  const { data, update, toast } = useStore();
  const [s, setS] = useState(data.providers[0].id);
  const [cat, setCat] = useState("Malpractice premium");
  const [amt, setAmt] = useState("");
  const [memo, setMemo] = useState("");
  const CATS = ["Malpractice premium", "Health insurance", "Disability insurance", "Life insurance", "401(k) match", "Licenses and DEA", "CME and society dues", "Hospital privileges and board fees", "Cell phone", "Car lease"];
  const add = () => {
    const n = Number(amt.replace(/[$,]/g, ""));
    update((d) => { d.payouts!.expenses.push({ id: `ex${Date.now().toString(36)}`, surgeonId: s, at: new Date().toISOString(), category: cat, amount: n, memo: memo || undefined }); });
    toast(`${m2(n)} ${cat.toLowerCase()} added. It comes off ${data.providers.find((p) => p.id === s)?.name}'s payout this month.`);
    onClose();
  };
  return (
    <Modal title="Add an expense paid for a surgeon" onClose={onClose}>
      <div className="stack s12">
        <label className="field"><span>Surgeon</span><select value={s} onChange={(e) => setS(e.target.value)}>{data.providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="field"><span>Expense</span><select value={cat} onChange={(e) => setCat(e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <div className="grid g2"><label className="field"><span>Amount</span><input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} /></label><label className="field"><span>Note</span><input value={memo} onChange={(e) => setMemo(e.target.value)} /></label></div>
        <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}><button className="btn" onClick={onClose}>Cancel</button><button className="btn ink" disabled={!Number(amt.replace(/[$,]/g, ""))} onClick={add}>Add</button></div>
      </div>
    </Modal>
  );
}

/* ---------- imports ---------- */

const IMPORTS: { k: ImportKind; title: string; hint: string; accept: string; icon: string; template: string }[] = [
  { k: "cases", title: "Cases and surgeon roles", hint: "From your EMR or surgery schedule: one row per CPT per surgeon, with primary or assistant. Works with any EMR.", accept: ".csv,.xlsx,.txt", icon: "visit", template: "cases" },
  { k: "835", title: "Payments from an 835", hint: "The remittance file from your clearinghouse or billing company. Matched to cases by account; roles come from the case, since EOBs often don't say.", accept: ".835,.txt,.edi,.x12", icon: "claim", template: "835" },
  { k: "payments", title: "Payments from an EOB sheet", hint: "If EOBs are keyed into Excel today: date, account, CPT, amount, type (insurance, IDR award, patient, refund).", accept: ".csv,.xlsx,.txt", icon: "dollar", template: "payments" },
  { k: "contracts", title: "Surgeon contracts", hint: "One row per surgeon: overhead %, splits, salary draw, IDR fee share, expenses owed back. Saves as a new contract version.", accept: ".csv,.xlsx,.txt", icon: "note", template: "contracts" },
  { k: "history", title: "Payout history (backfill)", hint: "The old payout spreadsheet, up to 18 months. Arrow recalculates every month and shows what each surgeon was over or under paid.", accept: ".csv,.xlsx,.txt", icon: "layers", template: "history" },
];

interface Staged { kind: ImportKind; file: string; rows: string[][]; text?: string; map: ColumnMap; result?: ImportResult }

function Imports({ all, go }: { all: Map<string, Statement>; go: (t: Tab, s?: string, k?: string) => void }) {
  const { data, update, toast } = useStore();
  const book = data.payouts!;
  const [staged, setStaged] = useState<Staged | null>(null);
  const [err, setErr] = useState("");
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  const hist = book.periods.filter((p) => p.status === "historical" || p.status === "reconstructed");
  const variance = useMemo(() => backfillVariance(book, all, data.providers), [book, all, data.providers]);
  const reconstructed = book.periods.some((p) => p.status === "reconstructed");
  const openKey = book.periods.find((p) => p.status === "open")?.key ?? monthKey(new Date());
  const trued = book.adjustments.some((a) => a.from?.startsWith("Backfill"));

  const sampleText = (k: ImportKind) => k === "history" ? sampleHistoryCsv(book, data.providers) : k === "cases" ? sampleCasesCsv() : k === "835" ? sample835(book) : k === "contracts" ? sampleContractsCsv(book, data.providers)
    : toCsv([["Payment Date", "Account", "Patient", "Payer", "CPT", "Amount", "Type"], ...waitingOnPayment(book).slice(2, 4).flatMap((c) => c.lines.filter((l) => l.role === "primary").map((l) => [new Date().toLocaleDateString("en-US"), c.account, c.patientName, c.payer.replace(" (out of network)", ""), l.cpt, Math.round(l.billed * 0.18), "Insurance"]))]);
  const fileName = (k: ImportKind) => ({ history: "payout-history-sample.csv", cases: "cases-sample.csv", "835": "remittance-sample.835", payments: "eob-payments-sample.csv", contracts: "contracts-sample.csv" })[k];

  const stage = (kind: ImportKind, file: string, rows: string[][], text?: string) => {
    setErr("");
    if (kind === "835") { const result = import835(text ?? "", book.cases); setStaged({ kind, file, rows: [], text, map: {}, result }); return; }
    if (!rows.length) { setErr("That file looks empty."); return; }
    setStaged({ kind, file, rows, map: detectColumns(rows[0]) });
  };
  const onFile = async (kind: ImportKind, f: File) => {
    try {
      if (/\.xlsx$/i.test(f.name)) stage(kind, f.name, await readXlsx(await f.arrayBuffer()));
      else { const text = await f.text(); stage(kind, f.name, kind === "835" ? [] : parseCsv(text), text); }
    } catch (e) { setErr(e instanceof Error ? e.message : "Couldn't read that file."); }
  };

  const run = (s: Staged): ImportResult => {
    if (s.result) return s.result;
    if (s.kind === "history") return importHistory(s.rows, s.map, data.providers, book.goLive);
    if (s.kind === "cases") return importCases(s.rows, s.map, data.providers, book.cases);
    if (s.kind === "payments") return importPayments(s.rows, s.map, book.cases);
    return importContracts(s.rows, data.providers, book);
  };
  const commit = () => {
    if (!staged) return;
    const res = run(staged);
    const at = new Date().toISOString();
    update((d) => {
      const b = d.payouts!;
      if (staged.kind === "history") {
        // Replace an earlier history import rather than adding to it.
        const old = new Set(b.cases.filter((c) => c.id.startsWith("hc-")).map((c) => c.id));
        b.cases = b.cases.filter((c) => !old.has(c.id)); b.payments = b.payments.filter((p) => !old.has(p.caseId));
        b.cases.push(...res.cases); b.payments.push(...res.payments);
        for (const p of b.periods) if (res.months.includes(p.key) && p.status === "historical") p.status = "reconstructed";
      } else if (staged.kind === "contracts") {
        for (const c of res.contracts ?? []) { const i = b.contracts.findIndex((x) => x.surgeonId === c.surgeonId); if (i >= 0) b.contracts[i] = c; else b.contracts.push(c); }
      } else {
        b.cases.push(...res.cases); b.payments.push(...res.payments);
        b.unmatched = [...(b.unmatched ?? []), ...res.unmatched];
      }
      b.imports.unshift({ id: `imp${Date.now().toString(36)}`, at, file: staged.file, kind: staged.kind, rows: staged.kind === "835" ? res.matched + res.unmatched.length : staged.rows.length - 1, months: res.months, skipped: res.skipped.length, matched: res.matched });
      b.log.unshift({ at, by: ADMIN, text: `Imported ${staged.file}: ${summary(staged.kind, res)}`, period: openKey });
    });
    toast(`Imported ${staged.file}. ${summary(staged.kind, res)}.`);
    setStaged(null);
  };
  const trueUp = () => {
    update((d) => {
      for (const v of variance) if (Math.abs(v.diff) >= 1) d.payouts!.adjustments.push({ id: `adj-${v.surgeonId}-${Date.now().toString(36)}`, surgeonId: v.surgeonId, period: openKey, amount: v.diff, memo: v.diff > 0 ? "Underpaid in the months before Arrow" : "Overpaid in the months before Arrow", from: `Backfill of ${hist.length} months` });
      d.payouts!.log.unshift({ at: new Date().toISOString(), by: OWNER, text: `Approved backfill true-ups into ${monthLabel(openKey)}`, period: openKey });
    });
    toast(`True-ups added to ${monthLabel(openKey)} statements as F12 lines.`);
  };

  return (
    <div className="stack s16">
      <div className="card">
        <div className="ch"><h2>Keep your EMR and billing company</h2></div>
        <p className="small">Physician payouts runs on top of whatever you use today. Bring in cases with surgeon roles from your EMR, payments from your billing company&apos;s 835 files or your EOB spreadsheet, and each surgeon&apos;s contract. Practices on Arrow skip all of this, because cases and ERAs flow in on their own.</p>
        {err && <p className="small" style={{ color: "var(--bad)" }} role="alert">{err}</p>}
      </div>
      <div className="grid g3 imports">
        {IMPORTS.map((x) => (
          <div key={x.k} className="card imp">
            <div className="row" style={{ gap: 8 }}><span className="tico t-info" aria-hidden="true"><Icon name={x.icon} size={14} /></span><h3 style={{ margin: 0 }}>{x.title}</h3></div>
            <p className="small muted">{x.hint}</p>
            <input type="file" accept={x.accept} hidden ref={(el) => { inputs.current[x.k] = el; }} onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(x.k, f); e.target.value = ""; }} />
            <div className="row wrap" style={{ gap: 8, marginTop: "auto" }}>
              <button className="btn sm ink" onClick={() => inputs.current[x.k]?.click()}>Choose file</button>
              <button className="btn sm" onClick={() => { const t = sampleText(x.k); stage(x.k, fileName(x.k), x.k === "835" ? [] : parseCsv(t), t); }}>Try the sample</button>
              <button className="btn sm ghost" onClick={() => download(fileName(x.k), sampleText(x.k), x.k === "835" ? "text/plain" : "text/csv")}>Template</button>
            </div>
            <div className="tiny muted">{x.k === "835" ? "835 (X12 5010)" : "CSV or Excel (.xlsx)"}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="ch"><h2>Payout history</h2><span className="tiny muted">{hist.length} months before Arrow · {hist.filter((p) => p.status === "reconstructed").length} reconstructed</span></div>
        <div className="months">
          {book.periods.filter((p) => p.status !== "open").map((p) => <button key={p.key} className={`mo ${p.status}`} onClick={() => p.status !== "historical" && go(p.status === "reconstructed" || p.status === "closed" || p.status === "review" ? "close" : "statements", undefined, p.key)} title={STATUS_LABEL[p.status]}><span>{monthLabel(p.key, true)}</span><span className="tiny">{STATUS_LABEL[p.status]}</span></button>)}
        </div>
        {!reconstructed ? <p className="small muted" style={{ marginTop: 10 }}>The months before go-live haven&apos;t been worked through. Import the old payout spreadsheet above, and Arrow recalculates each one under the contracts in force then.</p> : (
          <>
            <table className="t resp" style={{ marginTop: 12 }}>
              <thead><tr><th>Surgeon</th><th className="right">Recalculated production</th><th className="right">Paid at the time</th><th className="right">Difference</th><th className="right">Rows never worked</th></tr></thead>
              <tbody>{variance.map((v) => <tr key={v.surgeonId}><td className="b">{data.providers.find((p) => p.id === v.surgeonId)?.name}</td><td className="right">{m2(v.recalculated)}</td><td className="right">{m2(v.paid)}</td><td className={`right b ${v.diff > 0 ? "up" : v.diff < 0 ? "down" : ""}`}>{v.diff > 0 ? "Owed " : v.diff < 0 ? "Overpaid " : ""}{m2(Math.abs(v.diff))}</td><td className="right">{v.missed}</td></tr>)}</tbody>
            </table>
            <p className="tiny muted">Most of the gap is payments nobody worked through, and IDR awards paid at 80/20 instead of 83.33/16.67.</p>
            <div className="row" style={{ gap: 8, marginTop: 8 }}>{trued ? <span className="pill ok"><Icon name="check" size={12} /> True-ups added to {monthLabel(openKey)}</span> : <button className="btn sm ink" onClick={trueUp}>Add true-ups to {monthLabel(openKey)}</button>}</div>
          </>
        )}
      </div>

      {book.imports.length > 0 && (
        <div className="card">
          <div className="ch"><h2>Imports</h2></div>
          <table className="t resp"><thead><tr><th>When</th><th>File</th><th>What</th><th className="right">Rows</th><th className="right">Skipped</th></tr></thead>
            <tbody>{book.imports.map((i) => <tr key={i.id}><td>{date(i.at, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td><td>{i.file}</td><td>{IMPORTS.find((x) => x.k === i.kind)?.title}</td><td className="right">{i.rows}</td><td className="right">{i.skipped}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      {staged && <ImportPreview staged={staged} setStaged={setStaged} run={run} onCommit={commit} />}
    </div>
  );
}

function summary(kind: ImportKind, r: ImportResult) {
  if (kind === "history") return `${r.payments.length.toLocaleString()} payments on ${r.cases.length} cases across ${r.months.length} months${r.skipped.length ? `, ${r.skipped.length} rows skipped` : ""}`;
  if (kind === "cases") return `${r.cases.length} cases with surgeon roles${r.skipped.length ? `, ${r.skipped.length} rows skipped` : ""}`;
  if (kind === "contracts") return `${r.contracts?.length ?? 0} contracts saved as new versions`;
  return `${r.matched} payments matched to cases and calculated${r.unmatched.length ? `, ${r.unmatched.length} need a case` : ""}`;
}

function ImportPreview({ staged, setStaged, run, onCommit }: { staged: Staged; setStaged: (s: Staged | null) => void; run: (s: Staged) => ImportResult; onCommit: () => void }) {
  const res = useMemo(() => run(staged), [staged, run]);
  const head = staged.rows[0] ?? [];
  const req = staged.kind === "history" || staged.kind === "cases" || staged.kind === "payments" ? REQUIRED[staged.kind] : [];
  const missing = req.filter((k) => staged.map[k] === undefined);
  const keys = (Object.keys(COL_LABEL) as ColKey[]).filter((k) => staged.kind === "history" || !["paidAtTime", "paidAssistant"].includes(k));
  const ok = staged.kind === "835" ? res.matched + res.unmatched.length > 0 : staged.kind === "contracts" ? (res.contracts?.length ?? 0) > 0 : !missing.length && (res.payments.length > 0 || res.cases.length > 0);
  return (
    <Modal title={`Import ${staged.file}`} onClose={() => setStaged(null)}>
      <div className="stack s12">
        {staged.kind !== "835" && staged.kind !== "contracts" && (
          <div>
            <div className="tiny muted b" style={{ marginBottom: 6 }}>Columns, matched by name. Fix any that are wrong.</div>
            <div className="colmap">
              {keys.map((k) => (
                <label key={k} className="field"><span>{COL_LABEL[k]}{req.includes(k) ? " *" : ""}</span>
                  <select value={staged.map[k] ?? ""} onChange={(e) => setStaged({ ...staged, map: { ...staged.map, [k]: e.target.value === "" ? undefined : Number(e.target.value) } })}>
                    <option value="">Not in file</option>{head.map((h, i) => <option key={i} value={i}>{h}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </div>
        )}
        <div className="audit-calc">
          {missing.length ? <div className="small" style={{ color: "var(--bad)" }}>Needs a column for {missing.map((k) => COL_LABEL[k].toLowerCase()).join(", ")}.</div>
            : <div className="small b">{summary(staged.kind, res)}</div>}
          {res.months.length > 0 && <div className="tiny muted">{monthLabel(res.months[0])} to {monthLabel(res.months[res.months.length - 1])}</div>}
          {res.skipped.slice(0, 4).map((s) => <div key={s.row} className="tiny muted">Row {s.row}: {s.why}</div>)}
          {res.unmatched.slice(0, 3).map((u) => <div key={u.id} className="tiny muted">Claim {u.claim} ({u.patient}, {u.cpt}): no matching case, you&apos;ll pick one</div>)}
          {staged.kind === "contracts" && res.contracts?.map((c) => { const t = c.versions[c.versions.length - 1]; return <div key={c.surgeonId} className="tiny">{c.surgeonId}: {pctS(t.overheadPct)} overhead, {pctS(t.split.primary)}/{pctS(t.split.assistant)}, IDR {pctS(t.idrSplit.primary)}, draw {money(t.annualDraw)}</div>; })}
        </div>
        {staged.kind !== "835" && staged.rows.length > 1 && (
          <div className="tw"><table className="t mini"><thead><tr>{head.slice(0, 9).map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{staged.rows.slice(1, 4).map((r, i) => <tr key={i}>{r.slice(0, 9).map((v, j) => <td key={j} className="tiny">{v}</td>)}</tr>)}</tbody></table></div>
        )}
        {staged.kind === "835" && staged.text && <pre className="edi">{staged.text.split("~").slice(0, 12).join("~\n")}~</pre>}
        <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}><button className="btn" onClick={() => setStaged(null)}>Cancel</button><button className="btn ink" disabled={!ok} onClick={onCommit}>Import</button></div>
      </div>
    </Modal>
  );
}

