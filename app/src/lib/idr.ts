// Out-of-network disputes under the No Surprises Act: open negotiation, then federal IDR (independent dispute
// resolution). Built from how an out-of-network billing lead runs it today in a many-tab spreadsheet:
//   - The clock starts at the EOB. Open negotiation has to start within 30 business days of the first payment or
//     denial, and then runs 30 business days. If it ends without a deal, there are 4 business days to file for IDR.
//   - Every CPT line is its own dispute. A six-code surgery is six disputes unless they are batched.
//   - The package wins the case: EOB with the QPA, claim, op note, the negotiation record, benchmarks for the rate,
//     and why this case was harder than usual.
//   - Whether a plan is self-funded or fully insured decides where it goes (federal IDR or a state process).
// Sample data only. Arrow builds the package and tracks every date; disputes are filed in the federal IDR portal.
import type { PracticeData } from "./types";
import type { EligCheck } from "./eligibility";
import type { PayCase, PostedPayment } from "./payouts";

/* ---------- business days ---------- */

const DAY = 86400000;
const nthDow = (y: number, m: number, dow: number, n: number) => {
  const d = new Date(y, m, 1);
  const first = (dow - d.getDay() + 7) % 7;
  return new Date(y, m, 1 + first + (n - 1) * 7);
};
const lastDow = (y: number, m: number, dow: number) => {
  const d = new Date(y, m + 1, 0);
  return new Date(y, m, d.getDate() - ((d.getDay() - dow + 7) % 7));
};
const observed = (d: Date) => (d.getDay() === 6 ? new Date(d.getTime() - DAY) : d.getDay() === 0 ? new Date(d.getTime() + DAY) : d);
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const holidayCache = new Map<number, Set<string>>();
/** US federal holidays for a year, moved to the observed weekday. */
function holidays(y: number) {
  let s = holidayCache.get(y);
  if (s) return s;
  const list = [
    observed(new Date(y, 0, 1)), nthDow(y, 0, 1, 3), nthDow(y, 1, 1, 3), lastDow(y, 4, 1), observed(new Date(y, 5, 19)),
    observed(new Date(y, 6, 4)), nthDow(y, 8, 1, 1), nthDow(y, 9, 1, 2), observed(new Date(y, 10, 11)), nthDow(y, 10, 4, 4), observed(new Date(y, 11, 25)),
  ];
  s = new Set(list.map(key));
  holidayCache.set(y, s);
  return s;
}
export const isBusinessDay = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6 && !holidays(d.getFullYear()).has(key(d));
/** The date n business days after `from` (end of that day). */
export function addBusinessDays(from: string | number, n: number): string {
  const d = new Date(from); d.setHours(17, 0, 0, 0);
  let left = n;
  while (left > 0) { d.setDate(d.getDate() + 1); if (isBusinessDay(d)) left--; }
  return d.toISOString();
}
/** Business days from now until `to`. Negative once it has passed. */
export function businessDaysLeft(to: string, now = Date.now()): number {
  const end = new Date(to); end.setHours(0, 0, 0, 0);
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  if (+end === +d) return 0;
  const step = end > d ? 1 : -1;
  let n = 0;
  while (+d !== +end) { d.setDate(d.getDate() + step); if (isBusinessDay(d)) n += step; }
  return n;
}

/* ---------- model ---------- */

export type Funding = "self-funded" | "fully-insured";
export type Route = "federal" | "state";
export type Stage = "candidate" | "negotiation" | "file" | "selection" | "offers" | "decision" | "payment" | "closed" | "expired";
export type DocKey = "eob" | "claim" | "opnote" | "notice" | "response" | "benchmarks" | "circumstances" | "consent";
export const DOCS: { k: DocKey; label: string; hint: string }[] = [
  { k: "eob", label: "EOB or remittance with the QPA", hint: "From the 835. Shows the first payment, the QPA and the remark codes" },
  { k: "claim", label: "Claim as billed", hint: "CMS-1500 lines, CPTs, modifiers and charges" },
  { k: "opnote", label: "Signed operative report", hint: "From the chart. Must support every code in the dispute" },
  { k: "notice", label: "Open negotiation notice", hint: "Sent to the plan and the Departments through the federal IDR portal" },
  { k: "response", label: "Payer's response, or proof of none", hint: "Counteroffer or silence, with dates" },
  { k: "benchmarks", label: "Rate evidence", hint: "Area charge benchmarks for each code and the practice's own history with this payer" },
  { k: "circumstances", label: "Why this case was harder", hint: "Surgeon's training and experience, patient acuity, case complexity" },
  { k: "consent", label: "No notice-and-consent waiver", hint: "Confirms the patient didn't waive protections, or that the service can't be waived" },
];
export interface IdrItem { lineId: string; cpt: string; mod?: string; desc: string; billed: number; paid: number }
export interface IdrLog { at: string; text: string }
export interface Dispute {
  id: string; ref?: string; caseIds: string[]; patientId?: string; patientName: string; dos: string;
  payer: string; plan: string; funding: Funding; state: string; route: Route;
  procedure: string; surgeonId: string; facility: string; items: IdrItem[];
  /** First payment or denial: the day the clock starts. */
  eobAt: string;
  negStartedAt?: string; response?: { at: string; amount?: number; text: string };
  filedAt?: string; entity?: string; entityAt?: string; offer?: number; offerAt?: string; payerOffer?: number;
  decidedAt?: string; outcome?: "won" | "lost" | "settled"; award?: number; paidAt?: string; paidAmount?: number;
  fees: { admin: number; entity: number };
  docs: Record<DocKey, boolean>; log: IdrLog[];
}
/** A practice's charge for a code against area charge benchmarks. */
export interface FeeRow { cpt: string; desc: string; charge: number; p50: number; p80: number; updatedAt: string; updatedBy?: string }
export type GapKind = "missed" | "next-level" | "documentation" | "auth" | "global";
export interface CodingGap {
  id: string; kind: GapKind; caseId?: string; patientName: string; dos: string; surgeonId: string; procedure: string; payer: string;
  billed: string[]; title: string; detail: string; evidence: string; add?: { cpt: string; desc: string; charge: number }; replace?: string;
  status: "open" | "addendum" | "fixed" | "dismissed"; at?: string; by?: string;
}
export interface IdrBook { v: 1; disputes: Dispute[]; fees: FeeRow[]; gaps: CodingGap[]; imports: { at: string; file: string; rows: number }[] }

export const STAGES: { k: Stage; label: string; short: string; hint: string }[] = [
  { k: "candidate", label: "Start open negotiation", short: "Underpaid", hint: "Within 30 business days of the EOB" },
  { k: "negotiation", label: "Open negotiation", short: "Negotiating", hint: "30 business days with the plan" },
  { k: "file", label: "File for IDR", short: "File now", hint: "4 business days once negotiation ends" },
  { k: "selection", label: "IDR entity selection", short: "Entity", hint: "Entity confirmed within 3 business days" },
  { k: "offers", label: "Submit offer", short: "Offer due", hint: "Offer and fees within 10 business days of selection" },
  { k: "decision", label: "Awaiting decision", short: "Decision", hint: "Entity decides within 30 business days" },
  { k: "payment", label: "Award payment", short: "Award due", hint: "Plan pays within 30 calendar days of the decision" },
  { k: "closed", label: "Closed", short: "Closed", hint: "Paid, lost or settled" },
  { k: "expired", label: "Deadline missed", short: "Missed", hint: "A window closed before the next step" },
];
export const STAGE_LABEL = Object.fromEntries(STAGES.map((s) => [s.k, s.short])) as Record<Stage, string>;
export const STAGE_TONE: Record<Stage, string> = { candidate: "warn", negotiation: "peri", file: "bad", selection: "peri", offers: "warn", decision: "", payment: "warn", closed: "ok", expired: "bad" };

export const negEnd = (d: Dispute) => (d.negStartedAt ? addBusinessDays(d.negStartedAt, 30) : undefined);
export const responseDue = (d: Dispute) => (d.negStartedAt ? addBusinessDays(d.negStartedAt, 15) : undefined);

export function stageOf(d: Dispute, now = Date.now()): Stage {
  if (d.outcome === "lost" || d.outcome === "settled" || (d.outcome === "won" && d.paidAt)) return "closed";
  if (d.outcome === "won") return "payment";
  if (d.offerAt) return "decision";
  if (d.entityAt) return "offers";
  if (d.filedAt) return "selection";
  if (d.negStartedAt) {
    const end = +new Date(negEnd(d)!);
    if (now <= end) return "negotiation";
    return now <= +new Date(addBusinessDays(end, 4)) ? "file" : "expired";
  }
  return now <= +new Date(addBusinessDays(d.eobAt, 30)) ? "candidate" : "expired";
}
/** The next date that matters, and what happens on it. */
export function nextDeadline(d: Dispute, now = Date.now()): { at: string; what: string } | null {
  switch (stageOf(d, now)) {
    case "candidate": return { at: addBusinessDays(d.eobAt, 30), what: "Last day to start open negotiation" };
    case "negotiation": {
      const due = responseDue(d)!;
      if (!d.response && now <= +new Date(due)) return { at: due, what: "Plan's response due" };
      return { at: negEnd(d)!, what: "Open negotiation ends" };
    }
    case "file": return { at: addBusinessDays(negEnd(d)!, 4), what: "Last day to file for IDR" };
    case "selection": return { at: addBusinessDays(d.filedAt!, 3), what: "IDR entity confirmed" };
    case "offers": return { at: addBusinessDays(d.entityAt!, 10), what: "Offer and fees due" };
    case "decision": return { at: addBusinessDays(d.entityAt!, 30), what: "Entity's decision due" };
    case "payment": return { at: new Date(+new Date(d.decidedAt!) + 30 * DAY).toISOString(), what: "Award payment due from the plan" };
    default: return null;
  }
}
/** Every step's date, done or due, for the timeline in a dispute. */
export function timeline(d: Dispute) {
  const ne = negEnd(d);
  const steps: { label: string; at?: string; due?: string; done: boolean }[] = [
    { label: "EOB received", at: d.eobAt, done: true },
    { label: "Open negotiation started", at: d.negStartedAt, due: d.negStartedAt ? undefined : addBusinessDays(d.eobAt, 30), done: !!d.negStartedAt },
    { label: d.response?.amount ? `Plan countered at ${usd0(d.response.amount)}` : "Plan's response", at: d.response?.at, due: d.response ? undefined : responseDue(d), done: !!d.response },
    { label: "Open negotiation ends", at: ne && +new Date(ne) < Date.now() ? ne : undefined, due: ne && +new Date(ne) >= Date.now() ? ne : undefined, done: !!ne && +new Date(ne) < Date.now() },
    { label: "Filed for IDR", at: d.filedAt, due: d.filedAt || !ne ? undefined : addBusinessDays(ne, 4), done: !!d.filedAt },
    { label: d.entity ? `Entity confirmed: ${d.entity}` : "IDR entity confirmed", at: d.entityAt, due: d.entityAt || !d.filedAt ? undefined : addBusinessDays(d.filedAt, 3), done: !!d.entityAt },
    { label: d.offer ? `Offer submitted: ${usd0(d.offer)}` : "Offer and fees", at: d.offerAt, due: d.offerAt || !d.entityAt ? undefined : addBusinessDays(d.entityAt, 10), done: !!d.offerAt },
    { label: d.outcome === "won" ? "Entity chose the practice's offer" : d.outcome === "lost" ? "Entity chose the plan's offer" : d.outcome === "settled" ? "Settled with the plan" : "Decision", at: d.decidedAt, due: d.decidedAt || !d.entityAt ? undefined : addBusinessDays(d.entityAt, 30), done: !!d.decidedAt },
    ...(d.outcome === "won" ? [{ label: d.paidAt ? `Award paid: ${usd0(d.paidAmount ?? 0)}` : "Award paid", at: d.paidAt, due: d.paidAt ? undefined : new Date(+new Date(d.decidedAt!) + 30 * DAY).toISOString(), done: !!d.paidAt }] : []),
  ];
  return steps;
}

const usd0 = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
export const billedOf = (d: Dispute) => d.items.reduce((s, i) => s + i.billed, 0);
export const paidOf = (d: Dispute) => d.items.reduce((s, i) => s + i.paid, 0);
export const docsReady = (d: Dispute) => DOCS.filter((x) => x.k !== "response" || d.negStartedAt).every((x) => d.docs[x.k]);
export const missingDocs = (d: Dispute) => DOCS.filter((x) => !d.docs[x.k] && (x.k !== "notice" && x.k !== "response" ? true : !!d.negStartedAt));

/** What to ask for, code by code: the full charge up to the area 80th percentile. */
export function recommend(d: Dispute, fees: FeeRow[]) {
  const lines = d.items.map((i) => {
    // Benchmarks are for the surgeon's own fee; assistant (-80) and facility (-SG) lines ask for their charge.
    const f = i.mod === "80" || i.mod === "SG" ? undefined : fees.find((x) => x.cpt === i.cpt);
    const offer = f ? Math.min(i.billed, f.p80) : i.billed;
    return { ...i, p50: f?.p50, p80: f?.p80, offer, low: !!f && i.billed < f.p50 };
  });
  return { lines, total: lines.reduce((s, l) => s + l.offer, 0), low: lines.filter((l) => l.low) };
}

/** Disputes waiting to be filed that can go in together: same plan, same code, up to 50 lines. */
export function batches(disputes: Dispute[], now = Date.now()) {
  const groups = new Map<string, Dispute[]>();
  for (const d of disputes) {
    if (stageOf(d, now) !== "file" || d.route !== "federal") continue;
    const k = `${d.payer}|${d.plan}|${d.items[0]?.cpt}`;
    groups.set(k, [...(groups.get(k) ?? []), d]);
  }
  return [...groups.values()].filter((g) => g.length > 1).map((g) => {
    const take: Dispute[] = []; let n = 0;
    for (const d of g) { if (n + d.items.length > 50) break; take.push(d); n += d.items.length; }
    return { payer: g[0].payer, plan: g[0].plan, cpt: g[0].items[0].cpt, disputes: take, lines: n };
  });
}

/* ---------- actions ---------- */

const nowIso = () => new Date().toISOString();
const log = (d: Dispute, text: string, at = nowIso()) => { d.log.push({ at, text }); };
const find = (data: PracticeData, id: string) => data.idr?.disputes.find((x) => x.id === id);

export function startNegotiation(data: PracticeData, id: string) {
  const d = find(data, id); if (!d) return "";
  d.negStartedAt = nowIso(); d.docs.notice = true;
  log(d, `Open negotiation notice sent to ${d.payer} for ${d.items.length} line${d.items.length === 1 ? "" : "s"}, asking ${usd0(recommend(d, data.idr!.fees).total)} (simulated portal submission)`);
  return `Open negotiation started with ${d.payer}. Negotiation ends ${new Date(negEnd(d)!).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}
export function logResponse(data: PracticeData, id: string, amount?: number) {
  const d = find(data, id); if (!d) return "";
  d.response = { at: nowIso(), amount, text: amount ? `Counteroffer ${usd0(amount)}` : "No offer above the first payment" };
  d.docs.response = true;
  log(d, amount ? `${d.payer} countered at ${usd0(amount)}` : `${d.payer} held at the first payment`);
  return "Response logged";
}
export function settle(data: PracticeData, id: string, amount: number) {
  const d = find(data, id); if (!d) return "";
  d.outcome = "settled"; d.decidedAt = nowIso(); d.award = amount; d.paidAmount = amount;
  log(d, `Settled with ${d.payer} for ${usd0(amount)} during open negotiation`);
  return `Settled for ${usd0(amount)}`;
}
export function requestDoc(data: PracticeData, id: string, k: DocKey) {
  const d = find(data, id); if (!d) return "";
  d.docs[k] = true;
  const label = DOCS.find((x) => x.k === k)!.label.toLowerCase();
  log(d, k === "circumstances" ? "Surgeon's complexity summary drafted from the op note and signed" : k === "opnote" ? "Op note signed in the chart and attached" : `${label[0].toUpperCase()}${label.slice(1)} attached`);
  return "Added to the package";
}
let refN = 0;
export function fileIdr(data: PracticeData, id: string) {
  const d = find(data, id); if (!d) return "";
  d.filedAt = nowIso(); d.ref = d.ref ?? `DISP-${Math.floor(700000 + Math.random() * 299999)}${refN++ % 10}`;
  log(d, `Filed for federal IDR as ${d.ref}, ${d.items.length} line${d.items.length === 1 ? "" : "s"} (simulated portal submission)`);
  return `Filed as ${d.ref}`;
}
export function batchFile(data: PracticeData, ids: string[]) {
  const all = data.idr!.disputes;
  const [first, ...rest] = ids.map((i) => all.find((x) => x.id === i)!).filter(Boolean);
  if (!first) return "";
  for (const d of rest) {
    first.items.push(...d.items); first.caseIds.push(...d.caseIds);
    log(first, `Batched in ${d.patientName}'s ${d.procedure.toLowerCase()} (${d.items.map((i) => i.cpt).join(", ")})`);
  }
  data.idr!.disputes = all.filter((x) => !rest.includes(x));
  first.patientName = `${first.patientName} and ${rest.length} more`;
  fileIdr(data, first.id);
  return `${ids.length} disputes filed as one batch, ${first.items.length} lines`;
}
export function confirmEntity(data: PracticeData, id: string) {
  const d = find(data, id); if (!d) return "";
  d.entity = d.entity ?? "Certified IDR entity (assigned)"; d.entityAt = nowIso();
  log(d, "IDR entity confirmed, no conflict of interest");
  return "Entity confirmed. Offer due in 10 business days";
}
export function submitOffer(data: PracticeData, id: string, amount: number) {
  const d = find(data, id); if (!d) return "";
  d.offer = amount; d.offerAt = nowIso();
  log(d, `Offer of ${usd0(amount)} submitted with the package and fees paid (simulated)`);
  return "Offer submitted";
}
export function postAward(data: PracticeData, id: string) {
  const d = find(data, id); if (!d) return "";
  d.paidAt = nowIso(); d.paidAmount = Math.max(0, (d.award ?? 0) - paidOf(d));
  log(d, `Award payment of ${usd0(d.paidAmount)} posted from the ERA`);
  return `Award payment of ${usd0(d.paidAmount)} posted`;
}
export function chaseAward(data: PracticeData, id: string) {
  const d = find(data, id); if (!d) return "";
  log(d, `Late payment notice sent to ${d.payer}: award decided ${new Date(d.decidedAt!).toLocaleDateString("en-US")}, due within 30 days`);
  return "Late payment notice sent";
}

export function fixGap(data: PracticeData, id: string, how: "addendum" | "fixed" | "dismissed", by = "Billing") {
  const g = data.idr?.gaps.find((x) => x.id === id); if (!g) return "";
  g.status = how; g.at = nowIso(); g.by = by;
  return how === "addendum" ? "Addendum request sent to the surgeon" : how === "fixed" ? (g.add ? `${g.add.cpt} added to the claim` : g.replace ? `Claim updated to ${g.replace}` : "Marked fixed") : "Dismissed";
}
export function setCharge(data: PracticeData, cpts: string[], to: "p50" | "p80", by = "Billing") {
  let n = 0;
  for (const f of data.idr?.fees ?? []) if (cpts.includes(f.cpt) && f.charge < f[to]) { f.charge = f[to]; f.updatedAt = nowIso(); f.updatedBy = by; n++; }
  return n;
}

/* ---------- will this claim qualify? ---------- */

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };
export interface Outlook { pct: number; route: Route | "none"; funding?: Funding; reasons: { ok: boolean; text: string }[] }
/** Before the visit: how likely an out-of-network case is to be eligible for IDR, and where it would go. */
export function nsaOutlook(c: Pick<EligCheck, "id" | "payer" | "network" | "cpt">, state = "NY"): Outlook {
  const payer = c.payer.replace(/ \(out of network\)/, "");
  if (c.network === "in") return { pct: 0, route: "none", reasons: [{ ok: false, text: "In network. Payment follows the contract, so IDR doesn't apply" }] };
  if (/medicare|medicaid|tricare|va\b/i.test(payer)) return { pct: 0, route: "none", reasons: [{ ok: false, text: `${payer} isn't eligible for federal IDR` }] };
  const h = hash(c.id);
  const funding: Funding = h < 0.62 ? "self-funded" : "fully-insured";
  const facilityIn = hash(c.id + "f") < 0.86;
  const ancillary = c.cpt.some((x) => /^0[0-1]\d{3}$/.test(x));
  const waiver = !ancillary && hash(c.id + "w") < 0.12;
  const route: Route = funding === "fully-insured" && state === "NY" ? "state" : "federal";
  let pct = 92;
  const reasons: Outlook["reasons"] = [
    { ok: true, text: `${payer} commercial plan, practice is out of network` },
    { ok: true, text: funding === "self-funded" ? "Self-funded employer plan (ERISA): federal IDR" : `Fully insured plan regulated by ${state}: ${route === "state" ? `${state}'s own dispute process applies` : "federal IDR"}` },
  ];
  if (facilityIn) reasons.push({ ok: true, text: "Facility is in network with this plan, so surprise billing protections apply" });
  else { pct -= 55; reasons.push({ ok: false, text: "Facility is also out of network with this plan. Protections may not apply to a scheduled case" }); }
  if (ancillary) reasons.push({ ok: true, text: "Anesthesia can't be waived by patient consent" });
  else if (waiver) { pct -= 60; reasons.push({ ok: false, text: "Patient signed a notice-and-consent form, which waives protections for this service" }); }
  else reasons.push({ ok: true, text: "No notice-and-consent waiver on file" });
  if (route === "state") pct -= 8;
  return { pct: Math.max(5, Math.min(95, Math.round(pct / 5) * 5)), route, funding, reasons };
}

/* ---------- sample data ---------- */

const CPT_EXTRA: Record<string, string> = { "20937": "Autograft, separate incision (add-on)", "20936": "Autograft, local (add-on)", "29824": "Arthroscopic distal claviculectomy", "29828": "Arthroscopic biceps tenodesis", "22614": "Posterolateral fusion, each additional level (add-on)", "69990": "Operating microscope (add-on)" };
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Area charge benchmarks are sample numbers. Some codes are priced under the area median, the way a fee schedule drifts when nobody has looked at it in years. */
function sampleFees(cases: PayCase[], r: () => number): FeeRow[] {
  const by = new Map<string, { desc: string; billed: number[] }>();
  for (const c of cases) for (const l of c.lines) {
    if (l.stream === "facility" || l.mod === "80") continue;
    const x = by.get(l.cpt) ?? { desc: l.desc, billed: [] };
    x.billed.push(l.billed); by.set(l.cpt, x);
  }
  const under = new Set(["22840", "20930", "63035", "29826", "22853", "00630"]);
  const old = new Date(Date.now() - 9.4 * 365 * DAY).toISOString();
  return [...by.entries()].map(([cpt, x]) => {
    const charge = Math.round(x.billed.sort((a, b) => a - b)[Math.floor(x.billed.length / 2)] / 10) * 10;
    const p50 = Math.round(charge * (under.has(cpt) ? 1.22 + r() * 0.2 : 0.82 + r() * 0.12) / 10) * 10;
    return { cpt, desc: x.desc, charge, p50, p80: Math.round(p50 * (1.32 + r() * 0.12) / 10) * 10, updatedAt: under.has(cpt) ? old : new Date(Date.now() - (1 + r() * 2) * 365 * DAY).toISOString() };
  }).sort((a, b) => a.cpt.localeCompare(b.cpt));
}

const STATES = ["NY", "NY", "NY", "NJ", "CT"];
export function buildIdr(data: PracticeData): IdrBook | undefined {
  const book = data.payouts;
  if (!book) return undefined;
  const r = rng(77);
  const now = Date.now();
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const iso = (t: number) => new Date(t).toISOString();
  const pays = new Map<string, PostedPayment[]>();
  for (const p of book.payments) pays.set(p.caseId, [...(pays.get(p.caseId) ?? []), p]);
  const fees = sampleFees(book.cases, r);
  const disputes: Dispute[] = [];
  const docs = (all: boolean): Record<DocKey, boolean> => ({ eob: true, claim: true, opnote: all || r() < 0.8, notice: all, response: all, benchmarks: true, circumstances: all || r() < 0.55, consent: true });
  for (const c of book.cases) {
    const ps = pays.get(c.id) ?? [];
    const first = ps.filter((p) => p.kind === "initial").sort((a, b) => a.at.localeCompare(b.at))[0];
    if (!first) continue;
    const items: IdrItem[] = c.lines.map((l) => ({ lineId: l.id, cpt: l.cpt, mod: l.mod, desc: l.desc, billed: l.billed, paid: ps.filter((p) => p.lineId === l.id && p.kind === "initial").reduce((s, p) => s + p.amount, 0) }));
    const billed = items.reduce((s, i) => s + i.billed, 0); const paid = items.reduce((s, i) => s + i.paid, 0);
    const h = hash(c.id);
    const funding: Funding = h < 0.7 ? "self-funded" : "fully-insured";
    const state = STATES[Math.floor(hash(c.id + "s") * STATES.length)];
    const payer = c.payer.replace(/ \(out of network\)/, "");
    const base: Dispute = {
      id: `dsp-${c.id}`, caseIds: [c.id], patientId: c.patientId, patientName: c.patientName, dos: c.dos, payer,
      plan: funding === "self-funded" ? `${payer} self-funded employer plan` : `${payer} fully insured, ${state}`, funding, state,
      route: funding === "fully-insured" && state === "NY" ? "state" : "federal",
      procedure: c.procedure, surgeonId: c.lines[0].surgeonId, facility: c.facility, items, eobAt: first.at,
      fees: { admin: c.idr?.adminFee ?? 115, entity: c.idr?.entityFee ?? 595 }, docs: docs(!!c.idr), log: [{ at: first.at, text: `EOB posted: ${usd0(paid)} paid on ${usd0(billed)} billed (QPA basis)` }],
    };
    if (c.idr) {
      // Payouts tracks these as IDR cases; here the same disputes carry every date.
      base.route = "federal";
      base.ref = c.idr.ref;
      base.negStartedAt = c.idr.openedAt;
      log(base, `Open negotiation notice sent to ${payer}`, c.idr.openedAt);
      const rd = addBusinessDays(c.idr.openedAt, int(6, 14));
      if (+new Date(rd) < now) { const amt = r() < 0.6 ? Math.round(paid * (1.4 + r()) / 10) * 10 : undefined; base.response = { at: rd, amount: amt, text: amt ? `Counteroffer ${usd0(amt)}` : "No offer above the first payment" }; log(base, amt ? `${payer} countered at ${usd0(amt)}` : `${payer} held at the first payment`, rd); }
      else base.docs.response = false;
      if (c.idr.filedAt) {
        base.filedAt = c.idr.filedAt; log(base, `Filed for federal IDR as ${c.idr.ref}`, c.idr.filedAt);
        const ea = addBusinessDays(c.idr.filedAt, int(2, 3));
        if (+new Date(ea) < now) { base.entity = "Certified IDR entity (assigned)"; base.entityAt = ea; log(base, "IDR entity confirmed", ea); }
        const oa = base.entityAt ? addBusinessDays(base.entityAt, int(4, 9)) : undefined;
        if (oa && +new Date(oa) < now) { base.offer = c.idr.offer ?? Math.round(billed * 0.7); base.offerAt = oa; base.payerOffer = Math.round(paid * (1.1 + r() * 0.5)); log(base, `Offer of ${usd0(base.offer)} submitted with the package`, oa); }
      } else if (base.negStartedAt && +new Date(negEnd(base)!) < now) {
        // Past negotiation, not yet filed: in the 4-day window.
      }
      if (c.idr.decidedAt && base.offerAt) {
        base.decidedAt = c.idr.decidedAt; base.outcome = c.idr.status === "won" ? "won" : "lost"; base.award = c.idr.award;
        log(base, base.outcome === "won" ? `Entity chose the practice's offer of ${usd0(c.idr.award ?? 0)}` : `Entity chose ${payer}'s offer`, c.idr.decidedAt);
        const award = ps.filter((p) => p.kind === "idr-award").sort((a, b) => a.at.localeCompare(b.at))[0];
        if (award) { base.paidAt = award.at; base.paidAmount = ps.filter((p) => p.kind === "idr-award").reduce((s, p) => s + p.amount, 0); log(base, `Award payment of ${usd0(base.paidAmount)} posted from the ERA`, award.at); }
      }
      disputes.push(base);
      continue;
    }
    // Low first payments not yet in dispute: still inside the 30 business days, or missed.
    if (paid / billed > 0.3 || billed < 8000) continue;
    const ageBd = businessDaysLeft(first.at, now) * -1;
    if (ageBd > 90) continue;
    if (ageBd > 30 && r() < 0.6) continue;
    disputes.push(base);
  }
  // A few in open negotiation and the filing window, so every stage has work in it. Two with the same plan and
  // the same main code go first, so a batch is ready to file.
  const cand = disputes.filter((d) => stageOf(d, now) === "candidate");
  let pair: Dispute[] = [];
  for (const a of cand) { const b = cand.find((x) => x !== a && x.payer === a.payer && x.items[0].cpt === a.items[0].cpt); if (b) { pair = [a, b]; break; } }
  for (const x of pair) { x.route = "federal"; x.funding = pair[0].funding; x.plan = pair[0].funding === "self-funded" ? pair[0].plan : pair[0].plan; x.state = pair[0].state; }
  if (pair[1]) pair[1].plan = pair[0].plan;
  const open = [...pair, ...cand.filter((d) => !pair.includes(d) && d.route === "federal")].slice(0, 6);
  const back = (n: number) => { const x = new Date(now); let k = 0; while (k < n) { x.setDate(x.getDate() - 1); if (isBusinessDay(x)) k++; } x.setHours(10, 0, 0, 0); return x.toISOString(); };
  open.forEach((d, i) => {
    if (i >= 6) return;
    // The first three started long enough ago that negotiation has just ended: they're in the filing window now.
    const ago = i < 2 ? 30 + i : i === 2 ? 31 : 4 + i * 3;
    d.negStartedAt = back(ago); d.docs.notice = true;
    if (+new Date(d.eobAt) > +new Date(d.negStartedAt)) { d.eobAt = back(ago + int(3, 8)); d.log[0].at = d.eobAt; }
    log(d, `Open negotiation notice sent to ${d.payer}`, d.negStartedAt);
    if (i < 3 || i === 5) {
      const amount = i === 1 ? undefined : Math.round(paidOf(d) * 1.6 / 10) * 10;
      d.response = { at: addBusinessDays(d.negStartedAt, 12), amount, text: amount ? `Counteroffer ${usd0(amount)}` : "No offer above the first payment" };
      d.docs.response = true; log(d, `${d.payer} ${amount ? `countered at ${usd0(amount)}` : "held at the first payment"}`, d.response.at);
    }
  });
  return { v: 1, disputes: disputes.sort((a, b) => b.eobAt.localeCompare(a.eobAt)), fees, gaps: sampleGaps(data, book.cases, fees, now), imports: [] };
}

function sampleGaps(data: PracticeData, cases: PayCase[], fees: FeeRow[], now: number): CodingGap[] {
  const recent = cases.filter((c) => now - +new Date(c.dos) < 21 * DAY).sort((a, b) => b.dos.localeCompare(a.dos));
  const fee = (cpt: string, fallback: number) => fees.find((f) => f.cpt === cpt)?.charge ?? fallback;
  const pick = (re: RegExp, n = 0) => recent.filter((c) => re.test(c.procedure))[n];
  const out: CodingGap[] = [];
  const add = (c: PayCase | undefined, g: Omit<CodingGap, "id" | "caseId" | "patientName" | "dos" | "surgeonId" | "procedure" | "payer" | "billed" | "status">) => {
    if (!c) return;
    out.push({ id: `gap-${c.id}-${out.length}`, caseId: c.id, patientName: c.patientName, dos: c.dos, surgeonId: c.lines[0].surgeonId, procedure: c.procedure, payer: c.payer.replace(/ \(out of network\)/, ""), billed: [...new Set(c.lines.filter((l) => l.stream !== "facility").map((l) => `${l.cpt}${l.mod ? `-${l.mod}` : ""}`))], status: "open", ...g });
  };
  add(pick(/rotator cuff/i), { kind: "missed", title: "Distal clavicle excision documented, not billed", detail: "The op note describes resecting about 8 mm of the distal clavicle. That is its own code, 29824, and this payer's policy pays it with the cuff repair when it is documented as a separate procedure.", evidence: "\"...the distal clavicle was then resected using a burr, approximately 8 mm, with care to preserve the superior AC capsule...\"", add: { cpt: "29824", desc: CPT_EXTRA["29824"], charge: 9800 } });
  add(pick(/lumbar fusion/i), { kind: "next-level", title: "Bone graft taken through a separate incision", detail: "Billed as local autograft (20936). The note says the iliac crest graft came through a separate fascial incision, which is 20937. The note supports it as written.", evidence: "\"A separate fascial incision was made over the posterior iliac crest and corticocancellous graft was harvested...\"", replace: "20937", add: { cpt: "20937", desc: CPT_EXTRA["20937"], charge: 6200 } });
  add(pick(/decompression/i), { kind: "documentation", title: "Second level needs its own findings in the note", detail: "63035 is billed for the additional level, but the note only describes stenosis at L4-5. Ask the surgeon to add what was found and done at L5-S1, or take 63035 off before it is denied.", evidence: "\"Laminotomy and foraminotomy were performed at L4-5 and L5-S1.\" No findings recorded at L5-S1." });
  add(pick(/fusion/i, 1) ?? pick(/fusion/i), { kind: "documentation", title: "Assistant surgeon: medical necessity statement missing", detail: "The -80 line will be denied by this payer without a sentence on why a qualified assistant was needed. Most surgeons add one line to the op note.", evidence: "Assistant listed in the header. No statement of need in the body of the note." });
  add(pick(/two-level/i) ?? pick(/fusion/i, 2), { kind: "auth", title: "One level authorized, two levels done", detail: "The prior auth covers 22633 at L4-5. 22634 for L5-S1 was added in the OR. The payer accepts a retro update within 2 business days of surgery, so ask today.", evidence: "Auth on file covers CPT 22633 x1. Op note documents L4-5 and L5-S1." });
  add(pick(/knee replacement/i), { kind: "global", title: "Injection in the 90-day global period", detail: "A post-op visit for the knee also had a cortisone injection in the other shoulder. Cast and wound care are in the global package, but this injection is unrelated, so bill 20610 with modifier 79 and the shoulder diagnosis.", evidence: "Visit note: \"Right knee healing well. Left shoulder pain x3 weeks, injected subacromial space.\"", add: { cpt: "20610-79", desc: "Major joint injection, unrelated to the surgery", charge: fee("20610", 420) } });
  void data;
  return out;
}

/** Rows from a spreadsheet tracker: one per claim line. */
export function importTracker(data: PracticeData, rows: string[][], file: string) {
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (re: RegExp) => head.findIndex((h) => re.test(h));
  const ci = { patient: col(/patient/), dos: col(/dos|date of service/), payer: col(/payer|insurance|plan/), cpt: col(/cpt|code/), billed: col(/billed|charge/), paid: col(/paid|qpa|allowed/), eob: col(/eob|remit|payment date/), neg: col(/negotiat|notice/), ref: col(/idr|dispute|ref/) };
  const num = (s?: string) => Number(String(s ?? "").replace(/[$,\s]/g, "")) || 0;
  const date = (s?: string) => { const d = new Date(String(s ?? "")); return isNaN(+d) ? undefined : d.toISOString(); };
  let n = 0;
  for (const r of rows.slice(1)) {
    if (!r.some((x) => x?.trim())) continue;
    const eob = date(r[ci.eob]) ?? date(r[ci.dos]) ?? nowIso();
    const payer = r[ci.payer]?.trim() || "Unknown payer";
    const cpt = r[ci.cpt]?.trim() || "";
    const d: Dispute = {
      id: `dsp-imp-${Date.now().toString(36)}-${n}`, caseIds: [], patientName: r[ci.patient]?.trim() || "Imported patient", dos: date(r[ci.dos]) ?? eob, payer, plan: `${payer} (funding not yet verified)`,
      funding: "self-funded", state: "NY", route: "federal", procedure: "Imported from tracker", surgeonId: "", facility: "",
      items: [{ lineId: `imp${n}`, cpt, desc: cpt, billed: num(r[ci.billed]), paid: num(r[ci.paid]) }], eobAt: eob,
      negStartedAt: date(r[ci.neg]), ref: r[ci.ref]?.trim() || undefined, fees: { admin: 0, entity: 0 },
      docs: { eob: true, claim: true, opnote: false, notice: !!date(r[ci.neg]), response: false, benchmarks: true, circumstances: false, consent: false },
      log: [{ at: nowIso(), text: `Imported from ${file}` }],
    };
    data.idr!.disputes.unshift(d); n++;
  }
  data.idr!.imports.push({ at: nowIso(), file, rows: n });
  return n;
}
export const TRACKER_TEMPLATE = "Patient,DOS,Payer,CPT,Billed,Paid (QPA),EOB date,Negotiation notice sent,IDR ref\n";
export const extraDesc = (cpt: string) => CPT_EXTRA[cpt];
