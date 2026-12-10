/* Physician payouts for surgical practices.
 *
 * Every payment on a case goes into one pool for that case. The pool splits among the surgeons who took part:
 * 80/20 primary to assistant on a shared case, 83.33/16.67 once the case is in IDR (No Surprises Act independent
 * dispute resolution), all of it on a solo case. Each surgeon's part then loses their overhead % (or a CPT's own %).
 * Each month the surgeon's production is reduced by salary already paid as a draw, expenses the practice paid for
 * them, and their share of IDR fees. Salaried surgeons don't pay back a shortfall mid-year; it carries forward.
 *
 * Nothing here is stored as a result. Payout lines are recomputed from posted payments and the contract version in
 * force on the payment date, so every line can say which formula produced it and from what. Closing a period keeps a
 * snapshot of the totals, so a closed statement can always be checked against a recalculation.
 *
 * Practices that keep their own EMR and billing company use the same engine: cases with surgeon roles, payments
 * (835 remittance files, or a spreadsheet of EOBs) and contracts all come in as files (see the import section).
 */

import type { PracticeData } from "./types";

const DAY = 86400000;

/* ---------- types ---------- */

export type Role = "primary" | "assistant";
export type PayKind = "initial" | "idr-award" | "patient" | "refund";
export type IdrStatus = "negotiation" | "filed" | "won" | "lost";

/** Which part of the case a claim line bills: the surgeons' professional fee, anesthesia, or the ASC facility fee. Each has its own payout rules. */
export type Stream = "surgery" | "anesthesia" | "facility";
export const STREAM_LABEL: Record<Stream, string> = { surgery: "Surgery", anesthesia: "Anesthesia", facility: "ASC facility" };
/** Payee id used on facility lines: the surgery center itself, whose fee is distributed to its owners. */
export const ASC_ID = "asc";
export interface CaseLine { id: string; cpt: string; desc: string; mod?: string; surgeonId: string; role: Role; billed: number; stream?: Stream }
export const streamOf = (l: CaseLine): Stream => l.stream ?? "surgery";
export interface Idr { status: IdrStatus; ref: string; openedAt: string; filedAt?: string; decidedAt?: string; adminFee: number; entityFee: number; offer?: number; award?: number }
export interface PayCase {
  id: string; patientId?: string; patientName: string; account: string; dos: string; procedure: string; facility: string; payer: string;
  lines: CaseLine[]; idr?: Idr; source: "arrow" | "import";
}
export type Via = "ERA auto-post" | "Posted by hand" | "Imported" | "835 file";
export interface PostedPayment { id: string; caseId: string; lineId: string; at: string; amount: number; kind: PayKind; ref: string; via: Via; by?: string; paidAtTime?: Partial<Record<Role, number>> }
export interface Split { primary: number; assistant: number }
export interface Terms {
  version: number; effective: string; label: string;
  /** Share of the surgeon's part of each case kept by the practice for overhead. */
  overheadPct: number;
  /** How a shared case's pooled collections divide between primary and assistant. */
  split: Split; idrSplit: Split;
  /** CPT codes with their own overhead %. */
  cpt: { code: string; overheadPct: number }[];
  idrFeeShare: number;
  /** Overhead on anesthesia collections, for anesthesiologists. Falls back to overheadPct. */
  anesthesiaPct?: number;
  /** Salary paid through payroll, as a draw against production. */
  annualDraw: number;
  expenseOffset: boolean;
}
export interface Contract { surgeonId: string; kind: string; versions: Terms[] }
/** How the ASC facility fee is shared: the center keeps its operating costs, then distributes the rest by ownership. */
export interface FacilityRules {
  name: string; effective: string; operatingPct: number;
  owners: { id: string; pct: number }[];
  /** Everyone else who owns part of the center (other members, a management company), not paid through these statements. */
  otherOwners: string;
}
export interface Expense { id: string; surgeonId: string; at: string; category: string; amount: number; memo?: string }
export type PeriodStatus = "historical" | "reconstructed" | "closed" | "review" | "open";
export interface Period {
  key: string; status: PeriodStatus;
  approvals: Record<string, string>;
  sentAt?: string; closedAt?: string; closedBy?: string; paidOn?: string;
  snapshot?: Record<string, number>;
}
export interface LogEntry { at: string; by: string; text: string; period?: string; caseId?: string }
export interface Adjustment { id: string; surgeonId: string; period: string; amount: number; memo: string; from?: string }
export interface ImportRecord { id: string; at: string; file: string; kind: ImportKind; rows: number; months: string[]; skipped: number; matched?: number }
export type ImportKind = "history" | "cases" | "payments" | "835" | "contracts";
/** A payment from an 835 or EOB sheet that didn't match a case, waiting for someone to say whose it is. */
export interface Unmatched { id: string; at: string; claim: string; patient: string; cpt: string; amount: number; payer: string; ref: string }
export interface PayoutBook {
  goLive: string;
  cases: PayCase[]; payments: PostedPayment[]; contracts: Contract[]; expenses: Expense[]; periods: Period[];
  adjustments: Adjustment[]; imports: ImportRecord[]; log: LogEntry[]; unmatched?: Unmatched[];
  /** ASC facility fee rules. Anesthesia is paid under the anesthesiologist's own contract. */
  facility?: FacilityRules;
}

/* ---------- the formulas ---------- */

export const FORMULAS = {
  F1: { name: "Solo case", calc: "Collected × (1 − overhead %)" },
  F2: { name: "Shared case, primary surgeon", calc: "Case collections × 80% × (1 − overhead %)" },
  F3: { name: "Shared case, assistant surgeon", calc: "Case collections × 20% × (1 − overhead %)" },
  F4: { name: "IDR case, primary surgeon", calc: "Case collections × 83.33% × (1 − overhead %)" },
  F5: { name: "IDR case, assistant surgeon", calc: "Case collections × 16.67% × (1 − overhead %)" },
  F6: { name: "CPT with its own overhead", calc: "Collected × split × (1 − the CPT's overhead %)" },
  F7: { name: "Patient payment", calc: "(Collected − 2.9% card fee) × split × (1 − overhead %)" },
  F8: { name: "Payer refund or takeback", calc: "Reverses the split and overhead on the amount taken back" },
  F9: { name: "IDR fees", calc: "Fees the practice didn't get back × surgeon's share" },
  F10: { name: "Salary draw already paid", calc: "Monthly salary recouped from production; a shortfall carries forward" },
  F11: { name: "Expenses owed back", calc: "Malpractice, health insurance and other costs the practice paid for the surgeon" },
  F12: { name: "Prior-period true-up", calc: "Correction found when an earlier month was recalculated" },
  F13: { name: "Anesthesia", calc: "Anesthesia collections × (1 − anesthesia overhead %)" },
  F14: { name: "ASC facility distribution", calc: "Facility fee collected × (1 − ASC operating costs %) × ownership %" },
} as const;
export type FormulaCode = keyof typeof FORMULAS | "CF";
export const formulaName = (f: FormulaCode) => (f === "CF" ? "Shortfall carried from last month" : FORMULAS[f].name);
export const DEDUCTIONS: FormulaCode[] = ["F9", "F10", "F11", "CF"];

export interface PayoutLine {
  id: string; period: string; surgeonId: string; formula: FormulaCode; amount: number; base: number; expr: string;
  version?: number; caseId?: string; lineId?: string; paymentId?: string; at: string; note?: string;
}

/* ---------- periods ---------- */

export const monthKey = (d: string | Date) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`; };
export const monthLabel = (key: string, short = false) => { const [y, m] = key.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: short ? "short" : "long", year: "numeric" }); };
export const monthStart = (key: string) => { const [y, m] = key.split("-").map(Number); return new Date(y, m - 1, 1); };
export const addMonths = (key: string, n: number) => { const d = monthStart(key); d.setMonth(d.getMonth() + n); return monthKey(d); };

export const STATUS_LABEL: Record<PeriodStatus, string> = {
  historical: "Not worked through", reconstructed: "Reconstructed", closed: "Closed and paid", review: "Ready to close", open: "Open",
};

/* ---------- money helpers ---------- */

const r2 = (n: number) => Math.round(n * 100) / 100;
export const usd = (n: number) => `$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const pctS = (p: number) => `${Math.round(p * 10000) / 100}%`;

export function termsAt(c: Contract | undefined, at: string): Terms | undefined {
  if (!c) return undefined;
  const t = +new Date(at);
  return [...c.versions].sort((a, b) => b.effective.localeCompare(a.effective)).find((v) => +new Date(v.effective) <= t) ?? c.versions[0];
}

/** Plain-language summary of a contract version, for the contract card and the audit drawer. */
export function describeTerms(t: Terms): string[] {
  if (t.anesthesiaPct !== undefined) {
    const a = [`${pctS(t.anesthesiaPct)} overhead on anesthesia they bill (billing, CRNA support, supplies)`];
    if (t.annualDraw) a.push(`${usd(t.annualDraw)} salary a year (${usd(t.annualDraw / 12)} a month), a draw against production`);
    a.push(t.expenseOffset ? "Owes back expenses the practice pays for them" : "Practice covers their expenses");
    return a;
  }
  const out = [`${pctS(t.overheadPct)} overhead on their part of every case`];
  out.push(`Shared cases ${pctS(t.split.primary)} primary, ${pctS(t.split.assistant)} assistant. IDR cases ${pctS(t.idrSplit.primary)} and ${pctS(t.idrSplit.assistant)}`);
  for (const c of t.cpt) out.push(`CPT ${c.code} at ${pctS(c.overheadPct)} overhead`);
  out.push(t.idrFeeShare ? `${pctS(t.idrFeeShare)} of IDR fees on their cases` : "No share of IDR fees");
  if (t.annualDraw) out.push(`${usd(t.annualDraw)} salary a year (${usd(t.annualDraw / 12)} a month), a draw against production`);
  out.push(t.expenseOffset ? "Owes back expenses the practice pays for them" : "Practice covers their expenses");
  return out;
}

/** Who shares in a case, and how. The EMR knows primary and assistant from the claim, even when the EOB doesn't say. */
export function participants(c: PayCase) {
  const seen = new Map<string, Role>();
  for (const l of c.lines) if (streamOf(l) === "surgery") if (!seen.has(l.surgeonId) || l.role === "primary") seen.set(l.surgeonId, l.role);
  return [...seen.entries()].map(([surgeonId, role]) => ({ surgeonId, role }));
}
/** Once a case goes to IDR, money collected from then on is split the IDR way. */
export const isIdrPayment = (c: PayCase, at: string) => !!c.idr && at >= c.idr.openedAt;

/* ---------- the engine ---------- */

/** One payment, pooled with the rest of its case and split among the surgeons on the case, each under their contract that day. */
export function linesForPayment(book: PayoutBook, p: PostedPayment, idx?: Map<string, PayCase>): PayoutLine[] {
  const c = idx ? idx.get(p.caseId) : book.cases.find((x) => x.id === p.caseId);
  const l = c?.lines.find((x) => x.id === p.lineId);
  if (!c || !l) return [];
  const stream = streamOf(l);
  if (stream !== "surgery") return streamLines(book, p, c, l, stream);
  const who = participants(c);
  const shared = who.length > 1 && who.some((w) => w.role === "assistant");
  const idr = isIdrPayment(c, p.at);
  const period = monthKey(p.at);
  const out: PayoutLine[] = [];
  for (const w of who) {
    const t = termsAt(book.contracts.find((x) => x.surgeonId === w.surgeonId), p.at);
    if (!t) continue;
    const sp = idr ? t.idrSplit : t.split;
    const share = shared ? sp[w.role] : 1;
    const cptOh = t.cpt.find((x) => x.code === l.cpt)?.overheadPct;
    const oh = cptOh ?? t.overheadPct;
    let formula: FormulaCode = !shared ? "F1" : idr ? (w.role === "primary" ? "F4" : "F5") : w.role === "primary" ? "F2" : "F3";
    if (cptOh !== undefined) formula = "F6";
    let amt = p.amount;
    const sh = shared ? ` × ${pctS(share)}` : "";
    let expr = `${usd(amt)}${sh} × (1 − ${pctS(oh)})`;
    if (p.kind === "patient") { amt = p.amount * (1 - 0.029); formula = "F7"; expr = `(${usd(p.amount)} − ${usd(p.amount * 0.029)} card fee)${sh} × (1 − ${pctS(oh)})`; }
    if (p.kind === "refund") { formula = "F8"; expr = `−${usd(p.amount)}${sh} × (1 − ${pctS(oh)})`; }
    const note = [
      shared ? `${idr ? "IDR" : "Shared"} case, split ${who.map((x) => `${x.role} ${pctS(sp[x.role])}`).join(", ")}` : "Solo case",
      p.kind === "idr-award" ? `IDR award on ${c.idr?.ref}` : undefined,
      l.surgeonId !== w.surgeonId ? `Paid on the ${l.role} surgeon's claim line and pooled with the case` : undefined,
    ].filter(Boolean).join(". ");
    out.push({ id: `${p.id}-${w.surgeonId}`, period, surgeonId: w.surgeonId, formula, amount: r2(amt * share * (1 - oh)), base: p.amount, expr, version: t.version, caseId: c.id, lineId: l.id, paymentId: p.id, at: p.at, note });
  }
  return out;
}

/** Anesthesia and facility money is not pooled with the surgeons' fee: each has its own payee and rules. */
function streamLines(book: PayoutBook, p: PostedPayment, c: PayCase, l: CaseLine, stream: Stream): PayoutLine[] {
  const period = monthKey(p.at);
  const base = p.kind === "patient" ? p.amount * (1 - 0.029) : p.amount;
  const neg = p.kind === "refund" ? "−" : "";
  const card = p.kind === "patient" ? ` (less ${usd(p.amount * 0.029)} card fee)` : "";
  if (stream === "anesthesia") {
    const t = termsAt(book.contracts.find((x) => x.surgeonId === l.surgeonId), p.at);
    if (!t) return [];
    const oh = t.anesthesiaPct ?? t.overheadPct;
    return [{ id: `${p.id}-${l.surgeonId}`, period, surgeonId: l.surgeonId, formula: "F13", amount: r2(base * (1 - oh)), base: p.amount, expr: `${neg}${usd(p.amount)}${card} × (1 − ${pctS(oh)})`, version: t.version, caseId: c.id, lineId: l.id, paymentId: p.id, at: p.at,
      note: [`Anesthesia billed separately from the surgeons' fee, ${l.cpt}${l.mod ? `-${l.mod}` : ""}`, p.kind === "idr-award" ? `IDR award on ${c.idr?.ref}` : undefined].filter(Boolean).join(". ") }];
  }
  const f = book.facility;
  if (!f) return [];
  return f.owners.filter((o) => o.pct > 0).map((o) => ({
    id: `${p.id}-${o.id}`, period, surgeonId: o.id, formula: "F14" as FormulaCode, amount: r2(base * (1 - f.operatingPct) * o.pct), base: p.amount,
    expr: `${neg}${usd(p.amount)}${card} × (1 − ${pctS(f.operatingPct)}) × ${pctS(o.pct)}`, caseId: c.id, lineId: l.id, paymentId: p.id, at: p.at,
    note: [`${f.name} facility fee. ${pctS(f.operatingPct)} kept for the center's operating costs, the rest distributed by ownership`, p.kind === "idr-award" ? `IDR award on ${c.idr?.ref}` : undefined].filter(Boolean).join(". "),
  }));
}

export interface Statement {
  surgeonId: string; period: string; lines: PayoutLine[];
  production: number; deductions: number; carryIn: number; net: number; payout: number; carryOut: number;
  collected: number; cases: number;
}

/** Every surgeon's statement for every period, oldest first, so salary shortfalls carry forward month to month. */
export function computeAll(book: PayoutBook, providers: { id: string }[]): Map<string, Statement> {
  const out = new Map<string, Statement>();
  const byKey = new Map<string, PayoutLine[]>();
  const push = (l: PayoutLine) => { const k = `${l.surgeonId}|${l.period}`; (byKey.get(k) ?? byKey.set(k, []).get(k)!).push(l); };
  const collected = new Map<string, number>();
  const caseSet = new Map<string, Set<string>>();
  const idx = new Map(book.cases.map((c) => [c.id, c]));
  for (const p of book.payments) {
    for (const l of linesForPayment(book, p, idx)) {
      push(l);
      const k = `${l.surgeonId}|${l.period}`;
      collected.set(k, (collected.get(k) ?? 0) + p.amount);
      (caseSet.get(k) ?? caseSet.set(k, new Set()).get(k)!).add(p.caseId);
    }
  }
  // IDR fees land in the month the dispute was decided, on the case's primary surgeon.
  for (const c of book.cases) {
    if (!c.idr || (c.idr.status !== "won" && c.idr.status !== "lost") || !c.idr.decidedAt) continue;
    const lost = c.idr.status === "lost";
    const fee = c.idr.adminFee + (lost ? c.idr.entityFee : 0);
    for (const w of participants(c).filter((x) => x.role === "primary")) {
      const t = termsAt(book.contracts.find((x) => x.surgeonId === w.surgeonId), c.idr.decidedAt);
      if (!t?.idrFeeShare) continue;
      push({ id: `${c.id}-F9-${w.surgeonId}`, period: monthKey(c.idr.decidedAt), surgeonId: w.surgeonId, formula: "F9", amount: r2(-fee * t.idrFeeShare), base: fee,
        expr: `−${usd(fee)} × ${pctS(t.idrFeeShare)}`, version: t.version, caseId: c.id, at: c.idr.decidedAt,
        note: lost ? `Payer's offer chosen on ${c.idr.ref}: $${c.idr.adminFee} administrative fee and $${c.idr.entityFee} IDR entity fee not refunded` : `Practice won ${c.idr.ref}: $${c.idr.adminFee} administrative fee` });
    }
  }
  for (const e of book.expenses) {
    const t = termsAt(book.contracts.find((x) => x.surgeonId === e.surgeonId), e.at);
    if (!t?.expenseOffset) continue;
    push({ id: e.id, period: monthKey(e.at), surgeonId: e.surgeonId, formula: "F11", amount: -e.amount, base: e.amount, expr: `−${usd(e.amount)}`, version: t.version, at: e.at, note: e.category + (e.memo ? `. ${e.memo}` : "") });
  }
  for (const a of book.adjustments) push({ id: a.id, period: a.period, surgeonId: a.surgeonId, formula: "F12", amount: a.amount, base: a.amount, expr: `${a.amount < 0 ? "−" : "+"}${usd(a.amount)}`, at: monthStart(a.period).toISOString(), note: a.memo + (a.from ? `. ${a.from}` : "") });

  // Months nobody has worked through yet have no statement. Arrow starts each surgeon's balance fresh at go-live.
  const skip = new Set(book.periods.filter((p) => p.status === "historical").map((p) => p.key));
  const periods = [...new Set([...book.periods.map((p) => p.key), ...[...byKey.keys()].map((k) => k.split("|")[1])])].filter((k) => !skip.has(k)).sort();
  const goLive = monthKey(book.goLive);
  for (const prov of providers) {
    let carry = 0;
    for (const period of periods) {
      if (period === goLive) carry = 0;
      const k = `${prov.id}|${period}`;
      const lines = [...(byKey.get(k) ?? [])];
      const start = monthStart(period).toISOString();
      const t = termsAt(book.contracts.find((x) => x.surgeonId === prov.id), start);
      if (t?.annualDraw) lines.push({ id: `${k}-F10`, period, surgeonId: prov.id, formula: "F10", amount: -r2(t.annualDraw / 12), base: t.annualDraw / 12, expr: `−${usd(t.annualDraw)} ÷ 12`, version: t.version, at: start, note: "Paid through payroll" });
      if (carry < 0) lines.push({ id: `${k}-CF`, period, surgeonId: prov.id, formula: "CF", amount: r2(carry), base: carry, expr: `−${usd(carry)}`, at: start, note: "Last month's production didn't cover the salary draw" });
      lines.sort((a, b) => a.at.localeCompare(b.at));
      const production = r2(lines.filter((l) => !DEDUCTIONS.includes(l.formula)).reduce((s, l) => s + l.amount, 0));
      const deductions = r2(lines.filter((l) => DEDUCTIONS.includes(l.formula) && l.formula !== "CF").reduce((s, l) => s + l.amount, 0));
      const net = r2(production + deductions + Math.min(0, carry));
      const payout = net < 0 ? 0 : net;
      const carryOut = net < 0 ? net : 0;
      out.set(k, { surgeonId: prov.id, period, lines, production, deductions, carryIn: Math.min(0, carry), net, payout, carryOut, collected: r2(collected.get(k) ?? 0), cases: caseSet.get(k)?.size ?? 0 });
      carry = carryOut;
    }
  }
  return out;
}

export const stmt = (all: Map<string, Statement>, surgeonId: string, period: string) => all.get(`${surgeonId}|${period}`);

/** Cases with a line still waiting on its first payment: no payout until the money is in. */
export function waitingOnPayment(book: PayoutBook) {
  const paid = new Set(book.payments.map((p) => p.lineId));
  return book.cases.filter((c) => c.source === "arrow" && c.lines.some((l) => !paid.has(l.id)));
}

/** The expected first payment on a line, for posting by hand: what this payer has paid on this CPT before. */
export function expectedPayment(book: PayoutBook, c: PayCase, l: CaseLine) {
  const seen: number[] = [];
  for (const p of book.payments) {
    if (p.kind !== "initial") continue;
    const cc = book.cases.find((x) => x.id === p.caseId); const ll = cc?.lines.find((x) => x.id === p.lineId);
    if (cc && ll && cc.payer === c.payer && ll.cpt === l.cpt && ll.role === l.role && ll.billed) seen.push(p.amount / ll.billed);
  }
  const ratio = seen.length ? seen.reduce((s, x) => s + x, 0) / seen.length : 0.3;
  return Math.round(l.billed * ratio);
}

/* ---------- CSV ---------- */

export function toCsv(rows: (string | number | undefined)[][]) {
  return rows.map((r) => r.map((v) => { const s = v === undefined ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\n");
}
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cur = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === "," || ch === "\t") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some((x) => x.trim())) rows.push(row); row = []; }
    else cur += ch;
  }
  row.push(cur); if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

/* ---------- imports ---------- */

/** Column names people use in EMR exports and payout spreadsheets, mapped to what the engine needs. */
const COLS = {
  date: /^(payment|paid|deposit|post(ed)?|check)[ _]?date$|^date$/i,
  dos: /^(dos|date of service|surgery date|service date)$/i,
  patient: /^(patient|patient name|name)$/i,
  account: /^(account|acct|mrn|account #|chart|claim|claim #|claim id)$/i,
  payer: /^(payer|insurance|carrier)$/i,
  cpt: /^(cpt|code|cpt code|procedure code)$/i,
  mod: /^(mod|modifier)$/i,
  surgeon: /^(surgeon|doctor|physician|provider|rendering provider)$/i,
  role: /^(role|surgeon role)$/i,
  billed: /^(billed|charge|charges|billed amount)$/i,
  amount: /^(amount|paid|payment|collected|payment amount|paid amount)$/i,
  type: /^(type|payment type|kind)$/i,
  idr: /^(idr|idr ref|dispute|dispute #)$/i,
  paidAtTime: /^(paid to surgeon|paid to primary|primary paid|paid at the time|surgeon paid|payout)$/i,
  paidAssistant: /^(paid to assistant|assistant paid)$/i,
  facility: /^(facility|location|place of service)$/i,
  procedure: /^(procedure|surgery|case)$/i,
  stream: /^(stream|revenue type|component|claim type|bill type|service type)$/i,
} as const;
export type ColKey = keyof typeof COLS;
export type ColumnMap = Partial<Record<ColKey, number>>;
export const COL_LABEL: Record<ColKey, string> = {
  date: "Payment date", dos: "Date of service", patient: "Patient", account: "Account or claim", payer: "Payer", cpt: "CPT", mod: "Modifier", surgeon: "Surgeon",
  role: "Role", billed: "Billed", amount: "Amount", type: "Payment type", idr: "IDR reference", paidAtTime: "Paid to primary at the time", paidAssistant: "Paid to assistant at the time", facility: "Facility", procedure: "Procedure", stream: "Surgery, anesthesia or facility",
};
export const REQUIRED: Record<"history" | "cases" | "payments", ColKey[]> = {
  history: ["date", "cpt", "surgeon", "amount"],
  cases: ["dos", "account", "cpt", "surgeon"],
  payments: ["date", "account", "cpt", "amount"],
};

export function detectColumns(header: string[]): ColumnMap {
  const m: ColumnMap = {};
  header.forEach((h, i) => { for (const [k, re] of Object.entries(COLS)) if (m[k as ColKey] === undefined && re.test(h.trim())) { m[k as ColKey] = i; break; } });
  return m;
}

const num = (s: string | undefined) => { const n = Number(String(s ?? "").replace(/[$,\s]/g, "").replace(/^\((.*)\)$/, "-$1")); return isNaN(n) ? 0 : n; };
function asDate(s: string | undefined): string | null {
  if (!s) return null;
  const t = s.trim();
  if (/^\d{8}$/.test(t)) return new Date(Number(t.slice(0, 4)), Number(t.slice(4, 6)) - 1, Number(t.slice(6, 8)), 12).toISOString(); // 835 CCYYMMDD
  if (/^\d{4,5}(\.\d+)?$/.test(t)) return new Date(Date.UTC(1899, 11, 30) + Number(t) * DAY + 12 * 3600000).toISOString(); // Excel serial day
  const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  const d = m ? new Date(Number(m[3].length === 2 ? `20${m[3]}` : m[3]), Number(m[1]) - 1, Number(m[2]), 12) : new Date(t.length === 10 ? `${t}T12:00:00` : t);
  return isNaN(+d) ? null : d.toISOString();
}
const roleOf = (s: string): Role => (/assist|\b80\b|\b82\b|\bas\b/i.test(s) ? "assistant" : "primary");
const kindOf = (typeS: string, amount: number): PayKind => (amount < 0 || /refund|takeback|recoup/i.test(typeS) ? "refund" : /idr|award|arbitrat/i.test(typeS) ? "idr-award" : /patient|coins|deduct|copay/i.test(typeS) ? "patient" : "initial");
/** Surgery, anesthesia or the facility fee, from a column if there is one, else from the modifier or who billed it. */
function streamFrom(streamS: string, roleS: string, mod: string, surgeonS: string): Stream {
  const t = `${streamS} ${roleS}`;
  if (/facil|asc|ub-?04|institutional/i.test(t) || /\bSG\b/i.test(mod) || /surgery center|surgical center|\basc\b/i.test(surgeonS)) return "facility";
  if (/anesth/i.test(t) || /\b(AA|QK|QX|QY|QZ)\b/i.test(mod)) return "anesthesia";
  return "surgery";
}
function findSurgeon(providers: { id: string; name: string }[], s: string) {
  const words = s.replace(/^dr\.?\s*/i, "").replace(/,?\s*(md|do)\b\.?/gi, "").trim().split(/[\s,]+/).filter((w) => w.length > 2);
  return providers.find((p) => words.some((w) => p.name.toLowerCase().split(/\s+/).includes(w.toLowerCase())));
}

export interface ImportResult {
  cases: PayCase[]; payments: PostedPayment[]; months: string[]; skipped: { row: number; why: string }[];
  /** Payments attached to cases already in the book. */
  matched: number; unmatched: Unmatched[]; contracts?: Contract[];
}
const emptyResult = (): ImportResult => ({ cases: [], payments: [], months: [], skipped: [], matched: 0, unmatched: [] });

/** History from the old payout spreadsheet: one row per payment, with the surgeon, role and what was paid out at the time. */
export function importHistory(rows: string[][], map: ColumnMap, providers: { id: string; name: string }[], cutoff: string): ImportResult {
  const res = emptyResult();
  const cases = new Map<string, PayCase>();
  const get = (r: string[], k: ColKey) => (map[k] === undefined ? "" : (r[map[k]!] ?? "").trim());
  rows.slice(1).forEach((r, i) => {
    const at = asDate(get(r, "date"));
    const amount = num(get(r, "amount"));
    const cpt = get(r, "cpt").replace(/-.*/, "");
    const stream = streamFrom(get(r, "stream"), get(r, "role"), get(r, "mod"), get(r, "surgeon"));
    const sur = stream === "facility" ? { id: ASC_ID, name: get(r, "surgeon") } : findSurgeon(providers, get(r, "surgeon"));
    if (!at) return res.skipped.push({ row: i + 2, why: "No payment date" });
    if (+new Date(at) >= +new Date(cutoff)) return res.skipped.push({ row: i + 2, why: "After go-live, already in Arrow" });
    if (!cpt || !amount) return res.skipped.push({ row: i + 2, why: "No CPT or amount" });
    if (!sur) return res.skipped.push({ row: i + 2, why: `Surgeon "${get(r, "surgeon")}" isn't on the team` });
    const account = get(r, "account") || get(r, "patient") || `row-${i}`;
    const dos = asDate(get(r, "dos")) ?? at;
    const ckey = `${account}|${dos.slice(0, 10)}`;
    let c = cases.get(ckey);
    if (!c) { c = { id: `hc-${cases.size + 1}`, patientName: get(r, "patient") || account, account, dos, procedure: get(r, "procedure"), facility: get(r, "facility"), payer: get(r, "payer"), lines: [], source: "import" }; cases.set(ckey, c); }
    const role = stream === "surgery" ? roleOf(get(r, "role") + " " + get(r, "mod")) : "primary";
    let line = c.lines.find((l) => l.cpt === cpt && l.surgeonId === sur.id && streamOf(l) === stream);
    if (!line) { line = { id: `${c.id}-l${c.lines.length + 1}`, cpt, desc: stream === "facility" ? `Facility fee, CPT ${cpt}` : CPT_DESC[cpt] ?? `CPT ${cpt}`, mod: get(r, "mod") || (role === "assistant" ? "80" : undefined), surgeonId: sur.id, role, billed: num(get(r, "billed")), ...(stream !== "surgery" ? { stream } : {}) }; c.lines.push(line); }
    const kind = kindOf(get(r, "type"), amount);
    const idrRef = get(r, "idr");
    if (idrRef && !c.idr) c.idr = { status: "filed", ref: idrRef, openedAt: dos, adminFee: 115, entityFee: 0 };
    if (kind === "idr-award" && c.idr) { c.idr.status = "won"; c.idr.decidedAt = at; }
    const pp = get(r, "paidAtTime"), pa = get(r, "paidAssistant");
    const paidAtTime = pp === "" && pa === "" ? undefined : { ...(pp !== "" ? { primary: num(pp) } : {}), ...(pa !== "" ? { assistant: num(pa) } : {}) };
    res.payments.push({ id: `hp${res.payments.length + 1}`, caseId: c.id, lineId: line.id, at, amount: kind === "refund" ? -Math.abs(amount) : amount, kind, ref: `Row ${i + 2}`, via: "Imported", paidAtTime });
  });
  res.cases = [...cases.values()];
  for (const c of res.cases) {
    c.procedure ||= c.lines.find((l) => l.role === "primary" && streamOf(l) === "surgery")?.desc ?? c.lines[0]?.desc ?? "";
    // An IDR case's earlier money was already split the IDR way by the old spreadsheet.
    if (c.idr) c.idr.openedAt = res.payments.filter((p) => p.caseId === c.id).map((p) => p.at).sort()[0] ?? c.idr.openedAt;
  }
  res.months = [...new Set(res.payments.map((p) => monthKey(p.at)))].sort();
  return res;
}

/** Cases from another EMR: who operated, in which role, on which CPTs. One row per CPT per surgeon. */
export function importCases(rows: string[][], map: ColumnMap, providers: { id: string; name: string }[], existing: PayCase[]): ImportResult {
  const res = emptyResult();
  const get = (r: string[], k: ColKey) => (map[k] === undefined ? "" : (r[map[k]!] ?? "").trim());
  const cases = new Map<string, PayCase>();
  rows.slice(1).forEach((r, i) => {
    const dos = asDate(get(r, "dos"));
    const account = get(r, "account");
    const cpt = get(r, "cpt").replace(/-.*/, "");
    const stream = streamFrom(get(r, "stream"), get(r, "role"), get(r, "mod"), get(r, "surgeon"));
    const sur = stream === "facility" ? { id: ASC_ID, name: get(r, "surgeon") } : findSurgeon(providers, get(r, "surgeon"));
    if (!dos || !account || !cpt) return res.skipped.push({ row: i + 2, why: "Needs a date of service, account and CPT" });
    if (!sur) return res.skipped.push({ row: i + 2, why: `Surgeon "${get(r, "surgeon")}" isn't on the team` });
    if (existing.some((c) => c.account === account)) return res.skipped.push({ row: i + 2, why: "Case already in Arrow" });
    let c = cases.get(account);
    if (!c) { c = { id: `ic-${account}`, patientName: get(r, "patient") || account, account, dos, procedure: get(r, "procedure"), facility: get(r, "facility"), payer: get(r, "payer"), lines: [], source: "import" }; cases.set(account, c); }
    const role = stream === "surgery" ? roleOf(get(r, "role") + " " + get(r, "mod")) : "primary";
    if (!c.lines.some((l) => l.cpt === cpt && l.surgeonId === sur.id && streamOf(l) === stream)) c.lines.push({ id: `${c.id}-l${c.lines.length + 1}`, cpt, desc: stream === "facility" ? `Facility fee, CPT ${cpt}` : CPT_DESC[cpt] ?? `CPT ${cpt}`, mod: get(r, "mod") || (role === "assistant" ? "80" : undefined), surgeonId: sur.id, role, billed: num(get(r, "billed")), ...(stream !== "surgery" ? { stream } : {}) });
    const idrRef = get(r, "idr");
    if (idrRef && !c.idr) c.idr = { status: "filed", ref: idrRef, openedAt: dos, adminFee: 115, entityFee: 0 };
  });
  res.cases = [...cases.values()];
  for (const c of res.cases) c.procedure ||= c.lines.find((l) => l.role === "primary" && streamOf(l) === "surgery")?.desc ?? "";
  return res;
}

/** Match one paid service line to a case line: same account or claim, same CPT. The primary's line wins when both billed it. */
function matchLine(cases: PayCase[], account: string, cpt: string, patient: string, mod = "") {
  const c = cases.find((x) => x.account === account) ?? (patient ? cases.find((x) => x.patientName.toLowerCase() === patient.toLowerCase()) : undefined);
  if (!c) return null;
  // Anesthesia codes only match anesthesia lines; a facility claim (SG, or the center as payee) matches the facility line.
  const same = c.lines.filter((x) => x.cpt === cpt);
  const l = /\bSG\b/i.test(mod) ? same.find((x) => streamOf(x) === "facility") ?? same[0] ?? c.lines[0]
    : same.find((x) => x.role === "primary" && streamOf(x) === "surgery") ?? same.find((x) => streamOf(x) !== "facility") ?? same[0] ?? c.lines[0];
  return { c, l };
}

/** EOB payments typed into a spreadsheet: matched to cases by account and CPT. Roles come from the case, not the EOB. */
export function importPayments(rows: string[][], map: ColumnMap, cases: PayCase[]): ImportResult {
  const res = emptyResult();
  const get = (r: string[], k: ColKey) => (map[k] === undefined ? "" : (r[map[k]!] ?? "").trim());
  rows.slice(1).forEach((r, i) => {
    const at = asDate(get(r, "date")); const amount = num(get(r, "amount")); const cpt = get(r, "cpt").replace(/-.*/, ""); const account = get(r, "account");
    if (!at || !amount) return res.skipped.push({ row: i + 2, why: "No payment date or amount" });
    const m = matchLine(cases, account, cpt, get(r, "patient"), get(r, "mod"));
    const ref = `EOB row ${i + 2}`;
    if (!m) return res.unmatched.push({ id: `um-${i}-${account}`, at, claim: account, patient: get(r, "patient"), cpt, amount, payer: get(r, "payer"), ref });
    const kind = kindOf(get(r, "type"), amount);
    res.payments.push({ id: `ip-${Date.now().toString(36)}-${i}`, caseId: m.c.id, lineId: m.l.id, at, amount: kind === "refund" ? -Math.abs(amount) : amount, kind, ref, via: "Imported" });
    res.matched++;
  });
  res.months = [...new Set(res.payments.map((p) => monthKey(p.at)))].sort();
  return res;
}

/** An 835 remittance file: one payment per SVC line, matched to cases by the claim's patient control number (CLP01). */
export function import835(text: string, cases: PayCase[]): ImportResult {
  const res = emptyResult();
  const segs = text.replace(/\r?\n/g, "").split("~").map((s) => s.trim()).filter(Boolean);
  let payDate = new Date().toISOString(); let trace = ""; let payer = "";
  let claim = ""; let patient = ""; let claimStatus = ""; let svcDate = "";
  segs.forEach((seg, i) => {
    const e = seg.split("*");
    if (e[0] === "BPR") payDate = asDate(e[16]) ?? payDate;
    if (e[0] === "TRN") trace = e[2] ?? "";
    if (e[0] === "N1" && e[1] === "PR") payer = e[2] ?? "";
    if (e[0] === "CLP") { claim = e[1] ?? ""; claimStatus = e[2] ?? ""; patient = ""; svcDate = ""; }
    if (e[0] === "NM1" && e[1] === "QC") patient = [e[4], e[3]].filter(Boolean).join(" ");
    if (e[0] === "DTM" && (e[1] === "472" || e[1] === "150")) svcDate = e[2] ?? "";
    if (e[0] === "SVC") {
      const comp = (e[1] ?? "").split(":");
      const cpt = comp[1] ?? ""; const amount = num(e[3]);
      if (!amount) return;
      const reversal = claimStatus === "22";
      const m = matchLine(cases, claim, cpt, patient, comp.slice(2).join(" "));
      const ref = `835 ${trace || "remit"}, claim ${claim}`;
      if (!m) { res.unmatched.push({ id: `um835-${i}`, at: payDate, claim, patient, cpt, amount: reversal ? -Math.abs(amount) : amount, payer, ref }); return; }
      res.payments.push({ id: `e835-${trace}-${i}`, caseId: m.c.id, lineId: m.l.id, at: payDate, amount: reversal ? -Math.abs(amount) : amount, kind: reversal ? "refund" : "initial", ref, via: "835 file" });
      res.matched++;
      void svcDate;
    }
  });
  res.months = [...new Set(res.payments.map((p) => monthKey(p.at)))].sort();
  return res;
}

/** Contracts as a sheet: one row per surgeon. Columns: surgeon, overhead, salary, IDR fee share, expenses, effective. */
export function importContracts(rows: string[][], providers: { id: string; name: string }[], book: PayoutBook): ImportResult {
  const res = emptyResult();
  const h = rows[0].map((x) => x.trim().toLowerCase());
  const col = (re: RegExp) => h.findIndex((x) => re.test(x));
  const ci = { surgeon: col(/surgeon|doctor|physician/), oh: col(/overhead/), draw: col(/salary|draw/), fee: col(/idr fee/), exp: col(/expense/), eff: col(/effective/), sp: col(/^split$|shared split|primary split/), isp: col(/idr split/) };
  const pct = (s: string | undefined, d: number) => { if (s === undefined || s.trim() === "") return d; const n = num(s.replace("%", "")); return n > 1 ? n / 100 : n; };
  const out: Contract[] = [];
  rows.slice(1).forEach((r, i) => {
    const sur = findSurgeon(providers, r[ci.surgeon] ?? "");
    if (!sur) return res.skipped.push({ row: i + 2, why: `Surgeon "${r[ci.surgeon] ?? ""}" isn't on the team` });
    const cur = book.contracts.find((c) => c.surgeonId === sur.id);
    const last = cur ? [...cur.versions].sort((a, b) => b.version - a.version)[0] : undefined;
    const primary = pct(r[ci.sp], last?.split.primary ?? 0.8); const idrP = pct(r[ci.isp], last?.idrSplit.primary ?? 0.8333);
    const t: Terms = {
      version: (last?.version ?? 0) + 1, effective: asDate(r[ci.eff]) ?? new Date().toISOString(), label: "Imported from contract sheet",
      overheadPct: pct(r[ci.oh], last?.overheadPct ?? 0.4), split: { primary, assistant: r2(1 - primary) }, idrSplit: { primary: idrP, assistant: Math.round((1 - idrP) * 10000) / 10000 },
      cpt: last?.cpt ?? [], idrFeeShare: pct(r[ci.fee], last?.idrFeeShare ?? 0), annualDraw: ci.draw >= 0 ? num(r[ci.draw]) : last?.annualDraw ?? 0,
      expenseOffset: ci.exp >= 0 ? !/^(no|n|false|0)$/i.test((r[ci.exp] ?? "").trim()) : last?.expenseOffset ?? true,
    };
    if (last?.anesthesiaPct !== undefined) t.anesthesiaPct = t.overheadPct;
    out.push({ surgeonId: sur.id, kind: cur?.kind ?? "Imported", versions: [...(cur?.versions ?? []), t] });
  });
  res.contracts = out;
  return res;
}

/** What the old spreadsheet paid each surgeon over the reconstructed months, against the recalculation. */
export function backfillVariance(book: PayoutBook, all: Map<string, Statement>, providers: { id: string; name: string }[]) {
  const hist = book.periods.filter((p) => p.status === "reconstructed").map((p) => p.key);
  const paid = new Map<string, number>(); const missed = new Map<string, number>();
  for (const p of book.payments) {
    if (p.via !== "Imported") continue;
    const c = book.cases.find((x) => x.id === p.caseId);
    if (!c) continue;
    const line = c.lines.find((x) => x.id === p.lineId);
    const stream = line ? streamOf(line) : "surgery";
    // ASC distributions were paid from the center's own books, so they are recalculated but not compared here.
    if (stream === "facility") continue;
    const payees = stream === "anesthesia" && line ? [{ surgeonId: line.surgeonId, role: "primary" as Role }] : participants(c);
    for (const w of payees) {
      const v = p.paidAtTime?.[w.role];
      if (v === undefined) missed.set(w.surgeonId, (missed.get(w.surgeonId) ?? 0) + 1);
      else paid.set(w.surgeonId, (paid.get(w.surgeonId) ?? 0) + v);
    }
  }
  return providers.map((prov) => {
    let production = 0;
    for (const k of hist) production += (stmt(all, prov.id, k)?.lines ?? []).filter((l) => !DEDUCTIONS.includes(l.formula) && l.formula !== "F12" && l.formula !== "F14").reduce((s2, l) => s2 + l.amount, 0);
    const pd = paid.get(prov.id) ?? 0;
    return { surgeonId: prov.id, recalculated: r2(production), paid: r2(pd), diff: r2(production - pd), missed: missed.get(prov.id) ?? 0 };
  });
}

/* ---------- sample data ---------- */

export const CPT_DESC: Record<string, string> = {
  "22633": "Lumbar interbody fusion, single level", "22634": "Lumbar interbody fusion, each additional level", "22840": "Posterior segmental instrumentation",
  "20930": "Allograft, morselized", "63030": "Lumbar laminotomy and discectomy, one level", "63035": "Laminotomy, each additional level",
  "22551": "Anterior cervical discectomy and fusion (ACDF)", "22845": "Anterior instrumentation", "22853": "Interbody biomechanical device",
  "00630": "Anesthesia, lumbar spine procedure", "00600": "Anesthesia, cervical spine procedure", "01402": "Anesthesia, total knee arthroplasty",
  "01400": "Anesthesia, open or arthroscopic knee procedure", "01630": "Anesthesia, open or arthroscopic shoulder procedure",
  "27447": "Total knee arthroplasty", "29881": "Knee arthroscopy with meniscectomy", "29827": "Arthroscopic rotator cuff repair", "29826": "Subacromial decompression (add-on)",
};

const ASC_NAME = "Crestline Surgery Center";
export const DEFAULT_FACILITY = (effective: string): FacilityRules => ({
  name: ASC_NAME, effective, operatingPct: 0.62,
  owners: [{ id: "p1", pct: 0.3 }, { id: "p2", pct: 0.2 }, { id: "p3", pct: 0.1 }, { id: "p4", pct: 0.1 }, { id: "p6", pct: 0.05 }],
  otherOwners: "Hudson Surgical Partners (management company), 25%",
});

type Proc = { name: string; surgeons: string[]; assist: number; lines: [string, number][]; facility: string; weight: number; anes: [string, number]; fac: number };
const PROCS: Proc[] = [
  { name: "Lumbar fusion", surgeons: ["p1", "p1", "p2"], assist: 0.9, lines: [["22633", 96000], ["22840", 28000], ["20930", 4200]], facility: ASC_NAME, weight: 4, anes: ["00630", 11800], fac: 88500 },
  { name: "Two-level lumbar fusion", surgeons: ["p1", "p2"], assist: 1, lines: [["22633", 96000], ["22634", 32000], ["22840", 28000], ["20930", 4200]], facility: "Lenox Hill Hospital", weight: 2, anes: ["00630", 14600], fac: 114000 },
  { name: "Lumbar decompression", surgeons: ["p1", "p2", "p2"], assist: 0.4, lines: [["63030", 28000], ["63035", 9500]], facility: ASC_NAME, weight: 3, anes: ["00630", 7400], fac: 34500 },
  { name: "Cervical fusion (ACDF)", surgeons: ["p2", "p2", "p1"], assist: 0.9, lines: [["22551", 78000], ["22845", 21000], ["22853", 9800]], facility: ASC_NAME, weight: 3, anes: ["00600", 9600], fac: 72000 },
  { name: "Total knee replacement", surgeons: ["p3"], assist: 0.35, lines: [["27447", 52000]], facility: ASC_NAME, weight: 4, anes: ["01402", 6800], fac: 48000 },
  { name: "Knee arthroscopy", surgeons: ["p4"], assist: 0, lines: [["29881", 14500]], facility: ASC_NAME, weight: 2, anes: ["01400", 3200], fac: 14000 },
  { name: "Rotator cuff repair", surgeons: ["p4"], assist: 0.2, lines: [["29827", 32000], ["29826", 8200]], facility: ASC_NAME, weight: 2, anes: ["01630", 4800], fac: 28500 },
];
const PAYERS = ["Aetna", "UnitedHealthcare", "Empire BlueCross", "Cigna", "Oxford Health", "UnitedHealthcare", "Aetna"];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const SPLIT: Split = { primary: 0.8, assistant: 0.2 };
const IDR_SPLIT: Split = { primary: 0.8333, assistant: 0.1667 };
export const DEFAULT_TERMS = (effective: string): Terms => ({ version: 1, effective, label: "Standard surgeon agreement", overheadPct: 0.4, split: { ...SPLIT }, idrSplit: { ...IDR_SPLIT }, cpt: [], idrFeeShare: 0, annualDraw: 0, expenseOffset: true });

export const CONTRACTS = (start: string, goLive: string): Contract[] => [
  { surgeonId: "p1", kind: "Partner, draw against production", versions: [
    { version: 1, effective: start, label: "Partner agreement 2024", overheadPct: 0.3, split: { ...SPLIT }, idrSplit: { ...IDR_SPLIT }, cpt: [], idrFeeShare: 0.5, annualDraw: 1200000, expenseOffset: true },
    { version: 2, effective: goLive, label: "Partner agreement, amended", overheadPct: 0.3, split: { ...SPLIT }, idrSplit: { ...IDR_SPLIT }, cpt: [{ code: "20930", overheadPct: 0.6 }], idrFeeShare: 0.5, annualDraw: 1200000, expenseOffset: true },
  ] },
  { surgeonId: "p2", kind: "Employed, draw against production", versions: [
    { version: 1, effective: start, label: "Employment agreement", overheadPct: 0.4, split: { ...SPLIT }, idrSplit: { ...IDR_SPLIT }, cpt: [], idrFeeShare: 0.5, annualDraw: 1100000, expenseOffset: true },
  ] },
  { surgeonId: "p3", kind: "Employed, draw against production", versions: [
    { version: 1, effective: start, label: "Employment agreement", overheadPct: 0.4, split: { ...SPLIT }, idrSplit: { ...IDR_SPLIT }, cpt: [], idrFeeShare: 0.25, annualDraw: 420000, expenseOffset: true },
  ] },
  { surgeonId: "p4", kind: "Employed, draw against production", versions: [
    { version: 1, effective: start, label: "Employment agreement", overheadPct: 0.4, split: { ...SPLIT }, idrSplit: { ...IDR_SPLIT }, cpt: [{ code: "29827", overheadPct: 0.35 }], idrFeeShare: 0, annualDraw: 420000, expenseOffset: true },
  ] },
  { surgeonId: "p6", kind: "Anesthesiologist, draw against production", versions: [
    { version: 1, effective: start, label: "Anesthesia agreement", overheadPct: 0.25, anesthesiaPct: 0.25, split: { ...SPLIT }, idrSplit: { ...IDR_SPLIT }, cpt: [], idrFeeShare: 0, annualDraw: 480000, expenseOffset: true },
  ] },
  { surgeonId: "p5", kind: "Assistant surgeon, draw against production", versions: [
    { version: 1, effective: start, label: "Assistant surgeon agreement", overheadPct: 0.4, split: { ...SPLIT }, idrSplit: { ...IDR_SPLIT }, cpt: [], idrFeeShare: 0, annualDraw: 360000, expenseOffset: true },
  ] },
];

/** The ten costs the practice pays for each surgeon and gets back from their payout. Monthly amounts by surgeon. */
const EXPENSES: [string, Record<string, number>, number][] = [
  ["Malpractice premium", { p1: 9800, p2: 9800, p3: 5200, p4: 3900, p5: 4100 , p6: 3600}, 1],
  ["Health insurance", { p1: 2350, p2: 1980, p3: 2350, p4: 1640, p5: 1980 , p6: 2350}, 1],
  ["Disability insurance", { p1: 1150, p2: 980, p3: 640, p4: 560, p5: 470 , p6: 620}, 1],
  ["Life insurance", { p1: 310, p2: 240, p3: 190, p4: 160, p5: 140 , p6: 150}, 1],
  ["401(k) match", { p1: 1938, p2: 1938, p3: 1938, p4: 1938, p5: 1938 , p6: 1938}, 1],
  ["Licenses and DEA", { p1: 888, p2: 888, p3: 888, p4: 888, p5: 888 , p6: 888}, 0.09],
  ["CME and society dues", { p1: 2400, p2: 1900, p3: 1500, p4: 1500, p5: 900 , p6: 1400}, 0.2],
  ["Hospital privileges and board fees", { p1: 1250, p2: 1250, p3: 980, p4: 980, p5: 760 , p6: 820}, 0.1],
  ["Cell phone", { p1: 145, p2: 120, p3: 120, p4: 120, p5: 95 , p6: 95}, 1],
  ["Car lease", { p1: 1490, p2: 1120, p3: 0, p4: 0, p5: 0 , p6: 0}, 1],
];

/** Cases and payments for one stretch of dates of service. */
function sampleCases(r: () => number, from: number, to: number, prefix: string, patients: { id?: string; name: string }[], now: number, source: PayCase["source"]) {
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const weighted = PROCS.flatMap((p) => Array(p.weight).fill(p) as Proc[]);
  const iso = (t: number) => new Date(t).toISOString();
  const cases: PayCase[] = []; const payments: PostedPayment[] = [];
  let n = 0, pn = 0, dn = 410 + Math.floor(r() * 300);
  for (let t = from; t < to; t += DAY) {
    const d = new Date(t); const dow = d.getDay();
    if (dow === 0 || dow === 6) continue;
    for (let k = int(1, 3); k > 0; k--) {
      const proc = pick(weighted);
      const s = pick(proc.surgeons);
      const asst = r() < proc.assist ? "p5" : undefined;
      const pt = pick(patients);
      const payer = pick(PAYERS);
      const id = `${prefix}${++n}`;
      const dos = iso(t + int(7, 15) * 3600000);
      const lines: CaseLine[] = proc.lines.map(([cpt, billed], i) => ({ id: `${id}-l${i + 1}`, cpt, desc: CPT_DESC[cpt], surgeonId: s, role: "primary", billed: Math.round(billed * (0.95 + r() * 0.1) / 10) * 10 }));
      if (asst) lines.push({ id: `${id}-l${lines.length + 1}`, cpt: proc.lines[0][0], desc: CPT_DESC[proc.lines[0][0]], mod: "80", surgeonId: asst, role: "assistant", billed: Math.round(lines[0].billed * 0.16 / 10) * 10 });
      // At the group's own surgery center, the group also bills anesthesia and the facility fee. At the hospital, the hospital bills both.
      if (proc.facility === ASC_NAME) {
        lines.push({ id: `${id}-l${lines.length + 1}`, cpt: proc.anes[0], desc: CPT_DESC[proc.anes[0]], mod: "AA", surgeonId: "p6", role: "primary", billed: Math.round(proc.anes[1] * (0.9 + r() * 0.2) / 10) * 10, stream: "anesthesia" });
        lines.push({ id: `${id}-l${lines.length + 1}`, cpt: proc.lines[0][0], desc: `Facility fee: ${proc.name.toLowerCase()}`, mod: "SG", surgeonId: ASC_ID, role: "primary", billed: Math.round(proc.fac * (0.95 + r() * 0.1) / 10) * 10, stream: "facility" });
      }
      const c: PayCase = { id, patientId: pt.id, patientName: pt.name, account: `CSO-${int(100000, 999999)}`, dos, procedure: proc.name, facility: proc.facility, payer: `${payer} (out of network)`, lines, source };
      cases.push(c);
      // Out-of-network first payments arrive 3 to 9 weeks after surgery, often a small fraction of billed charges.
      const lag = int(21, 63) * DAY;
      const ratio = r() < 0.55 ? 0.04 + r() * 0.1 : 0.22 + r() * 0.28;
      const paidAt = t + lag + int(9, 16) * 3600000;
      const era = `${payer.slice(0, 3).toUpperCase()}-EFT ${int(1000000, 9999999)}`;
      if (paidAt < now) for (const l of lines) payments.push({ id: `${prefix}p${++pn}`, caseId: id, lineId: l.id, at: iso(paidAt), amount: Math.round(l.billed * ratio), kind: "initial", ref: era, via: "ERA auto-post" });
      // Patient coinsurance and deductible.
      const ptAt = t + lag + int(10, 40) * DAY;
      if (r() < 0.4 && ptAt < now) payments.push({ id: `${prefix}p${++pn}`, caseId: id, lineId: lines[0].id, at: iso(ptAt), amount: int(3, 25) * 100, kind: "patient", ref: `Card ending ${int(1000, 9999)}`, via: "ERA auto-post" });
      // Low first payments on big cases go to open negotiation, then IDR.
      if (ratio < 0.16 && lines[0].billed > 20000 && r() < 0.85 && paidAt < now) {
        const opened = paidAt + int(3, 10) * DAY;
        const filed = opened + int(32, 40) * DAY;
        const decided = filed + int(35, 80) * DAY;
        const won = r() < 0.83;
        const total = lines.reduce((s2, l) => s2 + l.billed, 0);
        const initial = lines.reduce((s2, l) => s2 + Math.round(l.billed * ratio), 0);
        const award = Math.round(total * (0.55 + r() * 0.3));
        c.idr = { status: filed > now ? "negotiation" : decided > now ? "filed" : won ? "won" : "lost", ref: `DISP-${++dn}${int(1000, 9999)}`, openedAt: iso(Math.min(opened, now)), adminFee: 115, entityFee: pick([495, 595, 650, 700]), offer: award };
        if (filed <= now) c.idr.filedAt = iso(filed);
        if (decided <= now) c.idr.decidedAt = iso(decided);
        if (decided <= now && won) {
          c.idr.award = award;
          const awardAt = decided + int(12, 30) * DAY;
          if (awardAt < now) for (const l of lines) payments.push({ id: `${prefix}p${++pn}`, caseId: id, lineId: l.id, at: iso(awardAt + int(9, 15) * 3600000), amount: Math.round((award - initial) * (l.billed / total)), kind: "idr-award", ref: `${c.idr.ref} award`, via: "ERA auto-post" });
        }
      }
      // Now and then a payer takes some back.
      if (r() < 0.04 && paidAt + 70 * DAY < now) payments.push({ id: `${prefix}p${++pn}`, caseId: id, lineId: lines[0].id, at: iso(paidAt + int(40, 70) * DAY), amount: -Math.round(lines[0].billed * ratio * (0.2 + r() * 0.3)), kind: "refund", ref: `Overpayment recoupment, ${payer}`, via: "ERA auto-post" });
    }
  }
  return { cases, payments };
}

const fmtUS = (iso: string) => { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`; };

/** Months before Arrow, as the old payout spreadsheet would export them: one row per payment, per surgeon. */
export function sampleHistoryCsv(book: PayoutBook, providers: { id: string; name: string }[]) {
  const r = rng(90210);
  const goLive = new Date(book.goLive).getTime();
  const from = monthStart(addMonths(monthKey(book.goLive), -14)).getTime();
  const names = ["Margaret Ellison", "Daniel Ortega", "Rosalind Kerr", "Thomas Brandt", "Priya Natarajan", "Leonard Fogel", "Alicia Moreno", "Kenji Watanabe", "Eleanor Pratt", "Marcus Bell", "Ruth Adeyemi", "Gregory Lund", "Camila Soto", "Howard Nakamura", "Ingrid Holm", "Victor Salgado", "Teresa Quinn", "Wesley Dunn", "Farah Siddiqui", "Caleb Whitaker", "Josephine Abara", "Stuart Kemp", "Lucia Ferraro", "Desmond Hale"];
  const { cases, payments } = sampleCases(r, from, goLive - 40 * DAY, "x", names.map((name) => ({ name })), goLive, "import");
  const rows: (string | number | undefined)[][] = [["Payment Date", "DOS", "Patient", "Account", "Payer", "Stream", "CPT", "Modifier", "Surgeon", "Role", "Billed", "Amount", "Type", "IDR Ref", "Paid to Primary", "Paid to Assistant"]];
  const old = CONTRACTS(book.goLive, "2999-01-01T00:00:00.000Z");
  const tmp: PayoutBook = { ...book, cases, payments, contracts: old, facility: book.facility ?? DEFAULT_FACILITY(book.goLive) };
  for (const p of payments.filter((x) => +new Date(x.at) < goLive).sort((a, b) => a.at.localeCompare(b.at))) {
    const c = cases.find((x) => x.id === p.caseId)!;
    const l = c.lines.find((x) => x.id === p.lineId)!;
    const stream = streamOf(l);
    const prov = stream === "facility" ? { name: c.facility } : providers.find((x) => x.id === l.surgeonId)!;
    const right = linesForPayment(tmp, p);
    const who = stream === "anesthesia" ? [{ surgeonId: l.surgeonId, role: "primary" as Role }] : stream === "facility" ? [] : participants(c);
    // About one row in twelve was never worked through, and some IDR awards were paid at 80/20 instead of 83.33/16.67.
    const roll = r();
    const paidFor = (role: Role) => {
      const w = who.find((x) => x.role === role);
      if (!w) return "";
      const v = right.find((x) => x.surgeonId === w.surgeonId)?.amount ?? 0;
      if (p.kind === "idr-award" && roll < 0.55 && who.length > 1) return Math.round(v / IDR_SPLIT[role] * SPLIT[role] * 100) / 100;
      return v;
    };
    const missed = roll > 0.92;
    rows.push([fmtUS(p.at), fmtUS(c.dos), c.patientName, c.account, c.payer.replace(" (out of network)", ""), STREAM_LABEL[stream], l.cpt, l.mod, prov.name, stream === "anesthesia" ? "Anesthesiologist" : stream === "facility" ? "Facility" : l.role === "assistant" ? "Assistant" : "Primary", l.billed, p.amount,
      p.kind === "idr-award" ? "IDR award" : p.kind === "patient" ? "Patient" : p.kind === "refund" ? "Refund" : "Insurance", c.idr?.ref, missed ? "" : paidFor("primary"), missed ? "" : paidFor("assistant")]);
  }
  return toCsv(rows);
}

/** A sample 835 for the open month: two claims that match cases waiting on payment, one that doesn't. */
export function sample835(book: PayoutBook) {
  const waiting = waitingOnPayment(book).slice(0, 2);
  const d = new Date(); const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const segs = [`ISA*00*          *00*          *ZZ*87726          *ZZ*CRESTLINE      *${ymd.slice(2)}*1200*^*00501*000000917*0*P*:`, `GS*HP*87726*CRESTLINE*${ymd}*1200*917*X*005010X221A1`, "ST*835*0001",
    `BPR*I*0*C*ACH*CCP*01*021000021*DA*000123456*1066033492**01*021000089*DA*000987654*${ymd}`, `TRN*1*${8800000 + d.getDate() * 37}*1066033492`, "N1*PR*UNITEDHEALTHCARE", "N1*PE*CRESTLINE SPINE AND ORTHOPEDICS*XX*1407861234"];
  let total = 0;
  for (const c of waiting) {
    const [first, last] = [c.patientName.split(" ")[0], c.patientName.split(" ").slice(1).join(" ")];
    const lines = c.lines.filter((l) => l.role === "primary");
    const paid = lines.map((l) => Math.round(l.billed * 0.11));
    total += paid.reduce((s, x) => s + x, 0);
    segs.push(`CLP*${c.account}*1*${lines.reduce((s, l) => s + l.billed, 0)}*${paid.reduce((s, x) => s + x, 0)}*0*12*${c.account.replace(/\D/g, "")}01`, `NM1*QC*1*${last.toUpperCase()}*${first.toUpperCase()}`, `DTM*232*${c.dos.slice(0, 10).replace(/-/g, "")}`);
    lines.forEach((l, i) => segs.push(`SVC*HC:${l.cpt}${l.mod ? `:${l.mod}` : ""}*${l.billed}*${paid[i]}`, `CAS*CO*45*${l.billed - paid[i]}`));
  }
  segs.push("CLP*CSO-000417*1*28000*3080*0*12*00041701", "NM1*QC*1*NOVAK*HELENA", "SVC*HC:63030*28000*3080", "CAS*CO*45*24920");
  total += 3080;
  segs[3] = segs[3].replace("*0*C*", `*${total}*C*`);
  segs.push(`SE*${segs.length - 1}*0001`, "GE*1*917", "IEA*1*000000917");
  return segs.join("~\n") + "~";
}

export function sampleCasesCsv() {
  const t = new Date(Date.now() - 8 * DAY);
  const dos = fmtUS(t.toISOString());
  return toCsv([
    ["DOS", "Account", "Patient", "Payer", "Facility", "Procedure", "CPT", "Modifier", "Surgeon", "Role", "Billed"],
    [dos, "EXT-55120", "Harold Brennan", "Aetna", "Lenox Hill Hospital", "Lumbar fusion", "22633", "", "Dr. Adrian Vance", "Primary", 96000],
    [dos, "EXT-55120", "Harold Brennan", "Aetna", "Lenox Hill Hospital", "Lumbar fusion", "22840", "", "Dr. Adrian Vance", "Primary", 28000],
    [dos, "EXT-55120", "Harold Brennan", "Aetna", "Lenox Hill Hospital", "Lumbar fusion", "22633", "80", "Dr. Samuel Ochoa", "Assistant", 15360],
    [dos, "EXT-55133", "Gloria Pham", "Cigna", "Crestline Surgery Center", "Cervical fusion (ACDF)", "22551", "", "Dr. Leila Moradi", "Primary", 78000],
    [dos, "EXT-55133", "Gloria Pham", "Cigna", "Crestline Surgery Center", "Cervical fusion (ACDF)", "22551", "80", "Dr. Samuel Ochoa", "Assistant", 12480],
    [dos, "EXT-55133", "Gloria Pham", "Cigna", "Crestline Surgery Center", "Cervical fusion (ACDF)", "00600", "AA", "Dr. Mira Castellanos", "Anesthesia", 9600],
    [dos, "EXT-55133", "Gloria Pham", "Cigna", "Crestline Surgery Center", "Cervical fusion (ACDF)", "22551", "SG", "Crestline Surgery Center", "Facility", 96000],
  ]);
}

export function sampleContractsCsv(book: PayoutBook, providers: { id: string; name: string }[]) {
  const rows: (string | number)[][] = [["Surgeon", "Overhead %", "Shared split (primary)", "IDR split (primary)", "Annual salary draw", "IDR fee share %", "Expenses owed back", "Effective"]];
  for (const c of book.contracts) {
    const t = [...c.versions].sort((a, b) => b.version - a.version)[0];
    rows.push([providers.find((p) => p.id === c.surgeonId)?.name ?? c.surgeonId, Math.round(t.overheadPct * 100), `${t.split.primary * 100}%`, `${Math.round(t.idrSplit.primary * 10000) / 100}%`, t.annualDraw, Math.round(t.idrFeeShare * 100), t.expenseOffset ? "Yes" : "No", fmtUS(t.effective)]);
  }
  return toCsv(rows);
}

export function buildPayouts(data: PracticeData): PayoutBook {
  const r = rng(4242);
  const now = Date.now();
  const thisMonth = monthKey(new Date());
  const goLiveKey = addMonths(thisMonth, -5);
  const goLive = monthStart(goLiveKey).toISOString();
  const pts = data.patients.map((p) => ({ id: p.id, name: p.name }));
  // Cases from five months before go-live: their payments after go-live are in Arrow, earlier ones are history.
  const { cases, payments } = sampleCases(r, monthStart(addMonths(goLiveKey, -5)).getTime(), now - DAY, "c", pts, now, "arrow");
  const contracts = CONTRACTS(monthStart(addMonths(goLiveKey, -20)).toISOString(), goLive);
  const expenses: Expense[] = [];
  let en = 0;
  for (let k = addMonths(goLiveKey, -14); k <= thisMonth; k = addMonths(k, 1)) {
    for (const [cat, amounts, chance] of EXPENSES) for (const [s, amt] of Object.entries(amounts)) {
      if (!amt || r() > chance) continue;
      const at = new Date(monthStart(k).getTime() + (1 + Math.floor(r() * 24)) * DAY + 10 * 3600000);
      if (+at > now) continue;
      expenses.push({ id: `ex${++en}`, surgeonId: s, at: at.toISOString(), category: cat, amount: chance < 1 ? Math.round(amt * (0.9 + r() * 0.2)) : amt });
    }
  }
  const periods: Period[] = [];
  for (let k = addMonths(goLiveKey, -14); k <= thisMonth; k = addMonths(k, 1)) {
    const status: PeriodStatus = k < goLiveKey ? "historical" : k === thisMonth ? "open" : k === addMonths(thisMonth, -1) ? "review" : "closed";
    const p: Period = { key: k, status, approvals: {} };
    if (status === "closed") {
      const paid = new Date(monthStart(addMonths(k, 1)).getTime() + 14 * DAY);
      p.closedAt = new Date(paid.getTime() - 4 * DAY).toISOString(); p.closedBy = "Dr. Adrian Vance"; p.paidOn = paid.toISOString(); p.sentAt = new Date(paid.getTime() - 9 * DAY).toISOString();
      for (const prov of data.providers) p.approvals[prov.id] = new Date(paid.getTime() - (5 + Math.floor(r() * 3)) * DAY).toISOString();
    }
    if (status === "review") {
      p.sentAt = new Date(now - 2 * DAY).toISOString();
      p.approvals = { p3: new Date(now - 1 * DAY).toISOString(), p5: new Date(now - 0.3 * DAY).toISOString() };
    }
    periods.push(p);
  }
  const inArrow = payments.filter((p) => p.at >= goLive);
  // Cases settled before go-live live in the old spreadsheet, not here.
  const keep = cases.filter((c) => c.dos >= goLive || inArrow.some((p) => p.caseId === c.id));
  const book: PayoutBook = { goLive, cases: keep, payments: inArrow, contracts, expenses, periods, adjustments: [], imports: [], log: [], unmatched: [], facility: DEFAULT_FACILITY(contracts[0].versions[0].effective) };
  const all = computeAll(book, data.providers);
  for (const p of periods.filter((x) => x.status === "closed")) p.snapshot = Object.fromEntries(data.providers.map((prov) => [prov.id, stmt(all, prov.id, p.key)?.payout ?? 0]));
  const by = "Ana Ruiz";
  const review = periods.find((p) => p.status === "review")!;
  book.log = [
    ...periods.filter((p) => p.status === "closed").flatMap((p) => [
      { at: p.sentAt!, by, text: `Sent ${monthLabel(p.key)} statements to the surgeons`, period: p.key },
      { at: p.closedAt!, by: p.closedBy!, text: `Approved and closed ${monthLabel(p.key)}`, period: p.key },
    ]),
    { at: review.sentAt!, by, text: `Sent ${monthLabel(review.key)} statements to the surgeons`, period: review.key },
    { at: review.approvals.p3, by: "Dr. Graham Pierce", text: "Approved his statement", period: review.key },
    { at: review.approvals.p5, by: "Dr. Samuel Ochoa", text: "Approved his statement", period: review.key },
  ].sort((a, b) => b.at.localeCompare(a.at));
  return book;
}
