// Pre-visit eligibility and benefits. Every upcoming visit and surgery case is checked with the payer (an X12
// 270 inquiry and the 271 reply) a week before, again 72 hours before, and the morning of. Problems that turn
// into denials later (coverage ended, a Medicare Advantage plan that replaced original Medicare, the wrong member
// ID, a missing prior auth, another plan that pays first) are flagged with a fix while there's still time.
// Sample data only: checks are simulated until a clearinghouse is connected (see Integrations).
import type { Appointment, PracticeData } from "./types";
import { siteLabel } from "./asc";
import { recordPayment } from "./ledger";

export type EligFlagCode = "terminated" | "replaced" | "member-id" | "auth" | "cob" | "oon" | "estimate";

export interface EligFlag {
  code: EligFlagCode;
  severity: "block" | "warn";
  title: string;
  detail: string;
  /** The button that fixes it. */
  fix: string;
  /** The denial (CARC) or loss this prevents. */
  prevents: string;
  /** The plan to bill instead, for coverage that ended or was replaced. */
  newPlan?: { payer: string; memberId: string };
  fixedAt?: string;
  fixedText?: string;
}

export interface EligCheck {
  id: string;
  apptId: string;
  caseId?: string;
  patientId: string;
  start: string;
  service: string;
  cpt: string[];
  billed: number;
  payer: string;
  memberId: string;
  plan: string;
  group: string;
  coverage: "active" | "inactive";
  network: "in" | "out";
  planStart: string;
  copay: number;
  coinsurance: number;
  deductible: { total: number; met: number };
  /** 0 when the plan has no out-of-pocket maximum (original Medicare). */
  oop: { total: number; met: number };
  auth: "not-required" | "required" | "on-file";
  authNo?: string;
  estimate: { allowed: number; plan: number; patient: number };
  flags: EligFlag[];
  /** Collecting the patient's share before the visit: requested by text, then paid. */
  collect?: { requestedAt?: string; paidAt?: string; paid?: number; method?: string };
  checkedAt: string;
  trace: string;
  runs: { at: string; text: string }[];
}

export type EligState = "clear" | "action" | "blocked";
export const openFlags = (c: EligCheck) => c.flags.filter((f) => !f.fixedAt);
export function eligState(c: EligCheck): EligState {
  const o = openFlags(c);
  return o.some((f) => f.severity === "block") ? "blocked" : o.length ? "action" : "clear";
}
export const STATE_LABEL: Record<EligState, string> = { clear: "Clear", action: "Needs action", blocked: "Will deny" };
export const STATE_TONE: Record<EligState, string> = { clear: "ok", action: "warn", blocked: "bad" };

const DAY = 86400000;
const HOUR = 3600000;

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const isOriginalMedicare = (payer: string) => /^Medicare Part B/.test(payer);
const isMedicareAdv = (payer: string) => /Humana Gold|Medicare Advantage|AARP Medicare|Wellcare/i.test(payer);
const isOon = (payer: string) => /out of network/i.test(payer);
/** Payers that don't answer a 270 (workers' comp is verified with the adjuster; self-pay has nothing to check). */
export const checkable = (payer: string, memberId: string) => !!memberId && !/self-pay|workers' comp/i.test(payer);

/** Benefits the sample payer sends back, by kind of plan. Mid-December: most deductibles are met. */
function benefits(payer: string, r: () => number) {
  if (isOriginalMedicare(payer)) return { plan: "Medicare Part B", copay: 0, coinsurance: 0.2, deductible: { total: 283, met: r() < 0.8 ? 283 : 0 }, oop: { total: 0, met: 0 }, allowedPct: 0.39 };
  if (isMedicareAdv(payer)) return { plan: `${payer.replace(/ \(.*\)/, "")} HMO (Medicare Advantage)`, copay: 250, coinsurance: 0, deductible: { total: 0, met: 0 }, oop: { total: 4900, met: Math.round(800 + r() * 2400) }, allowedPct: 0.42 };
  if (/medicaid/i.test(payer)) return { plan: "State Medicaid", copay: 4, coinsurance: 0, deductible: { total: 0, met: 0 }, oop: { total: 0, met: 0 }, allowedPct: 0.3 };
  if (/dental/i.test(payer)) return { plan: `${payer}`, copay: 0, coinsurance: 0.2, deductible: { total: 50, met: 50 }, oop: { total: 2000, met: Math.round(300 + r() * 900) }, allowedPct: 0.7 };
  if (isOon(payer)) {
    const total = [5000, 6000, 7500][Math.floor(r() * 3)];
    return { plan: `${payer.replace(/ \(out of network\)/, "")}, out-of-network benefits`, copay: 0, coinsurance: 0.4, deductible: { total, met: Math.round(total * (0.3 + r() * 0.7)) }, oop: { total: total * 2, met: Math.round(total * (0.6 + r())) }, allowedPct: 0.55 };
  }
  const total = [1500, 2000, 3000][Math.floor(r() * 3)];
  return { plan: payer, copay: 40, coinsurance: 0.2, deductible: { total, met: r() < 0.7 ? total : Math.round(total * r() * 0.6) }, oop: { total: total * 3, met: Math.round(total * (1 + r())) }, allowedPct: 0.6 };
}

function estimate(c: Pick<EligCheck, "billed" | "copay" | "coinsurance" | "deductible" | "oop" | "network">, allowedPct: number, office: boolean) {
  const allowed = Math.round(c.billed * allowedPct);
  let patient: number;
  if (c.copay && (office || c.coinsurance === 0)) patient = Math.min(c.copay, allowed);
  else {
    const ded = Math.min(Math.max(0, c.deductible.total - c.deductible.met), allowed);
    patient = ded + Math.round((allowed - ded) * c.coinsurance);
  }
  if (c.oop.total) patient = Math.min(patient, Math.max(0, c.oop.total - c.oop.met));
  return { allowed, plan: allowed - patient, patient };
}

/** Rebuilds the estimate after a fix changes the plan. */
export function reprice(c: EligCheck) {
  const r = rng(`${c.id}:${c.payer}`);
  const b = benefits(c.payer, r);
  Object.assign(c, { plan: b.plan, copay: b.copay, coinsurance: b.coinsurance, deductible: b.deductible, oop: b.oop, network: isOon(c.payer) ? "out" : "in" });
  c.estimate = estimate(c, b.allowedPct, c.billed < 600);
}

const memberIdFor = (payer: string, r: () => number) =>
  `${payer.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase()}${Math.floor(100000000 + r() * 899999999)}`;

/** Upcoming insured visits in the next 7 days, soonest first. */
export function upcoming(d: PracticeData, now = Date.now()): Appointment[] {
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  return d.appointments
    .filter((a) => {
      const t = new Date(a.start).getTime();
      const p = d.patients.find((x) => x.id === a.patientId);
      return t >= start.getTime() && t < start.getTime() + 8 * DAY && (a.status === "scheduled" || a.status === "checked-in") && !!p && checkable(p.payer, p.memberId);
    })
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** Runs the check for one visit (sample 270/271). `seed` decides which sample problems it finds. */
export function runCheck(d: PracticeData, a: Appointment, now = Date.now(), problem?: EligFlagCode): EligCheck {
  const p = d.patients.find((x) => x.id === a.patientId)!;
  const r = rng(`elig:${a.id}`);
  const vt = d.visitTypes.find((v) => v.name === a.type);
  const sc = d.asc?.cases.find((c) => c.apptId === a.id);
  const cpt = sc ? [sc.cpt] : (vt?.codes ?? []).filter((c) => /^\d/.test(c) || /^D\d/.test(c));
  const billed = vt?.price ?? 250;
  const b = benefits(p.payer, r);
  const t = new Date(a.start).getTime();
  const away = t - now;
  const runs: EligCheck["runs"] = [];
  const at = (ms: number) => new Date(Math.min(now, ms)).toISOString();
  // Checked when the visit was booked (or 7 days out), again 72 hours out, and at 5 AM on the day.
  runs.push({ at: at(t - 7 * DAY), text: "Checked 7 days before the visit" });
  if (away < 3 * DAY) runs.push({ at: at(t - 3 * DAY), text: "Re-checked 72 hours before" });
  if (away < 20 * HOUR) { const m = new Date(t); m.setHours(5, 0, 0, 0); runs.push({ at: at(m.getTime()), text: "Re-checked at 5 AM on the day" }); }
  const highDollar = billed >= 1500;
  const c: EligCheck = {
    id: `elg-${a.id}`, apptId: a.id, caseId: sc?.id, patientId: p.id, start: a.start, service: sc?.procedure ? `${sc.procedure}${sc.side ? `, ${d.specialty === "eye-care" ? siteLabel(sc) : sc.side.toLowerCase()}` : ""}` : a.type, cpt, billed,
    payer: p.payer, memberId: p.memberId, plan: b.plan, group: isOriginalMedicare(p.payer) ? "" : `GRP-${Math.floor(10000 + r() * 89999)}`,
    coverage: "active", network: isOon(p.payer) ? "out" : "in", planStart: `${new Date(now).getFullYear()}-01-01`,
    copay: b.copay, coinsurance: b.coinsurance, deductible: b.deductible, oop: b.oop,
    auth: highDollar && !isOriginalMedicare(p.payer) ? "on-file" : "not-required",
    estimate: { allowed: 0, plan: 0, patient: 0 }, flags: [], checkedAt: runs[runs.length - 1].at,
    trace: `${Math.floor(1e9 + r() * 8e9)}`, runs,
  };
  if (c.auth === "on-file") c.authNo = `PA${Math.floor(100000 + r() * 899999)}`;
  c.estimate = estimate(c, b.allowedPct, billed < 600);

  const first = p.firstName;
  if (problem === "replaced") {
    // Original Medicare on the card, but the patient joined a Medicare Advantage plan: Medicare's 271 names the plan.
    const mapayer = "Humana Gold (Medicare Advantage)";
    c.coverage = "inactive";
    c.flags.push({
      code: "replaced", severity: "block", title: "Medicare Advantage plan replaced original Medicare",
      detail: `Medicare's reply shows ${first} enrolled in Humana Gold Plus HMO on Nov 1. Original Medicare won't pay for this ${sc ? "case" : "visit"}; Humana will, and needs its own member ID and auth.`,
      fix: "Bill Humana Gold instead", prevents: "Denial CO-24 (covered by a Medicare Advantage plan)",
      newPlan: { payer: mapayer, memberId: `H${Math.floor(10000000 + r() * 89999999)}` },
    });
  } else if (problem === "terminated") {
    const np = isOriginalMedicare(p.payer) || isMedicareAdv(p.payer) ? "Aetna Medicare Advantage (PPO)" : /united/i.test(p.payer) ? "Blue Cross PPO" : "UnitedHealthcare Choice Plus";
    c.coverage = "inactive";
    c.flags.push({
      code: "terminated", severity: "block", title: "Coverage ended",
      detail: `${p.payer} shows coverage ended on Nov 30. A coverage search found ${first} on ${np} since Dec 1 (new employer plan).`,
      fix: `Switch to ${np.replace(/ \(.*\)/, "")}`, prevents: "Denial CO-27 (coverage terminated)",
      newPlan: { payer: np, memberId: memberIdFor(np, r) },
    });
  } else if (problem === "member-id") {
    c.flags.push({
      code: "member-id", severity: "block", title: "Member ID doesn't match",
      detail: `The payer answered “invalid member ID” (AAA 72) for ${p.memberId}. Searching by name and date of birth found ${first} under a new ID from this year's card.`,
      fix: "Use the payer's member ID", prevents: "Denial CO-31 (patient not identified as insured)",
      newPlan: { payer: p.payer, memberId: memberIdFor(p.payer, r) },
    });
  } else if (problem === "auth") {
    c.auth = "required"; c.authNo = undefined;
    c.flags.push({
      code: "auth", severity: "block", title: "Prior auth required, none on file",
      detail: `${p.payer.replace(/ \(.*\)/, "")} requires approval for CPT ${cpt[0] ?? ""} at this site. Arrow drafted the request from the chart (diagnosis, imaging, failed conservative care).`,
      fix: "Send prior auth request", prevents: "Denial CO-197 (no authorization)",
    });
  } else if (problem === "cob") {
    const prim = "Cigna Open Access (employer plan)";
    c.flags.push({
      code: "cob", severity: "block", title: "Another plan pays first",
      detail: `The reply lists other coverage: ${first} is still working and has ${prim}, which is primary. ${p.payer.replace(/ \(.*\)/, "")} pays second.`,
      fix: "Bill Cigna first, this plan second", prevents: "Denial CO-22 (other coverage is primary)",
      newPlan: { payer: "Cigna Open Access", memberId: memberIdFor("Cigna", r) },
    });
  } else if (problem === "oon") {
    c.flags.push({
      code: "oon", severity: "warn", title: "No out-of-network benefits",
      detail: `This ${p.payer.replace(/ \(out of network\)/, "")} plan is an EPO and pays nothing out of network. ${first} would owe the full fee.`,
      fix: "Send self-pay quote and consent", prevents: "Denial CO-242 (not a network provider) and a surprised patient",
    });
    c.estimate = { allowed: billed, plan: 0, patient: billed };
  }
  estimateFlag(c, first);
  // Cards on file are charged when the patient booked online; others got a pay link 72 hours out.
  if (!c.flags.length && c.estimate.patient > 0 && away < 3 * DAY) {
    const x = r();
    if (x < 0.45) c.collect = { requestedAt: at(t - 3 * DAY), paidAt: at(t - 3 * DAY + 5 * HOUR), paid: c.estimate.patient, method: "Text-to-pay" };
    else if (x < 0.7) c.collect = { requestedAt: at(t - 3 * DAY) };
  }
  return c;
}

/** Flags the bills that surprise people: deductible still open on a procedure, or a large share either way. */
function estimateFlag(c: EligCheck, first: string) {
  c.flags = c.flags.filter((f) => f.code !== "estimate" || f.fixedAt);
  if (c.flags.some((f) => f.code === "oon" || f.code === "estimate")) return;
  const dedLeft = c.deductible.total - c.deductible.met;
  if (!((dedLeft > 0 && c.estimate.patient >= 250) || c.estimate.patient >= 1000)) return;
  const amt = c.estimate.patient.toLocaleString("en-US");
  c.flags.push({
    code: "estimate", severity: "warn", title: `${first} owes about $${amt}`,
    detail: `${dedLeft > 0 ? `$${dedLeft.toLocaleString("en-US")} of the deductible is left` : "Coinsurance applies"}. Send the estimate and a pay link now, so it's settled before ${c.caseId ? "surgery" : "the visit"}.`,
    fix: "Text estimate and pay link", prevents: "A balance billed after the visit",
  });
}

/** Sample problems spread over the next few days, in the order they are handed out. */
const PROBLEMS: EligFlagCode[] = ["replaced", "member-id", "auth", "terminated", "cob", "oon"];

/** Fills in checks for the next 7 days. Keeps existing checks (and any fixes); adds visits booked since. */
export function addEligibility(d: PracticeData, now = Date.now()) {
  if (d.kind !== "insurance") return;
  const list = upcoming(d, now);
  const have = new Map((d.eligibility ?? []).map((c) => [c.apptId, c]));
  const fresh = !d.eligibility;
  const pool = [...PROBLEMS];
  const out = list.map((a, i) => {
    const prev = have.get(a.id);
    if (prev) return prev;
    let problem: EligFlagCode | undefined;
    if (fresh && i % 3 === 1 && pool.length) {
      const p = d.patients.find((x) => x.id === a.patientId)!;
      const price = d.visitTypes.find((v) => v.name === a.type)?.price ?? 0;
      // Hand out the first problem that fits this patient's plan.
      const j = pool.findIndex((pr) => pr === "replaced" ? isOriginalMedicare(p.payer)
        : pr === "auth" ? !isOriginalMedicare(p.payer) && price >= 1500
        : pr === "cob" ? isOriginalMedicare(p.payer) || isOon(p.payer)
        : pr === "oon" ? isOon(p.payer)
        : true);
      if (j >= 0) problem = pool.splice(j, 1)[0];
    }
    return runCheck(d, a, now, problem);
  });
  d.eligibility = out;
}

/** Applies a flag's fix to the practice: new payer or member ID on the patient, auth on file, and so on. */
export function fixFlag(d: PracticeData, checkId: string, code: EligFlagCode, now = new Date().toISOString()): string {
  const c = d.eligibility?.find((x) => x.id === checkId);
  const f = c?.flags.find((x) => x.code === code && !x.fixedAt);
  if (!c || !f) return "";
  const p = d.patients.find((x) => x.id === c.patientId)!;
  let text = "";
  if ((code === "terminated" || code === "replaced" || code === "member-id" || code === "cob") && f.newPlan) {
    const was = `${p.payer} ${p.memberId}`;
    p.payer = f.newPlan.payer;
    p.memberId = f.newPlan.memberId;
    c.payer = f.newPlan.payer;
    c.memberId = f.newPlan.memberId;
    c.coverage = "active";
    if (code !== "member-id") c.planStart = `${new Date(now).getFullYear()}-${code === "replaced" ? "11" : "12"}-01`;
    reprice(c);
    estimateFlag(c, p.firstName);
    // Any open claim for this patient goes to the right payer too.
    d.claims.filter((x) => x.patientId === p.id && (x.status === "eligibility" || x.status === "ready")).forEach((x) => {
      x.payer = p.payer;
      x.history.push({ at: now, text: `Payer updated from the eligibility check: ${f.newPlan!.payer}` });
    });
    text = code === "member-id" ? `Member ID updated to ${p.memberId}` : code === "cob" ? `${p.payer} set as primary; ${was.split(" ").slice(0, -1).join(" ")} billed second` : `Now billing ${p.payer}, member ${p.memberId}`;
    // The new plan may need its own auth for a big-ticket case.
    if (code !== "member-id" && c.billed >= 1500 && !isOriginalMedicare(c.payer)) {
      c.auth = "required";
      if (!c.flags.some((x) => x.code === "auth" && !x.fixedAt)) c.flags.push({
        code: "auth", severity: "block", title: "New plan needs a prior auth",
        detail: `${c.payer.replace(/ \(.*\)/, "")} requires approval for CPT ${c.cpt[0] ?? ""}. Arrow drafted the request from the chart.`,
        fix: "Send prior auth request", prevents: "Denial CO-197 (no authorization)",
      });
    }
  } else if (code === "auth") {
    c.auth = "on-file";
    c.authNo = `PA${Math.floor(100000 + Math.random() * 899999)}`;
    text = `Prior auth approved, ${c.authNo} (simulated)`;
  } else if (code === "oon") {
    text = "Self-pay quote and out-of-network consent sent to the patient app";
  } else if (code === "estimate") {
    text = `Estimate of $${c.estimate.patient.toLocaleString("en-US")} and a pay link texted`;
    c.collect = { ...c.collect, requestedAt: now };
  }
  f.fixedAt = now;
  f.fixedText = text;
  c.runs.push({ at: now, text });
  d.activity.unshift({ at: now, text: `Eligibility: ${p.name}, ${text.charAt(0).toLowerCase()}${text.slice(1)}`, module: "RCM" });
  return text;
}

/** Re-runs every check now. Open problems stay until fixed; fixed ones stay fixed. */
export function recheckAll(d: PracticeData, now = Date.now()) {
  addEligibility(d, now);
  const at = new Date(now).toISOString();
  d.eligibility?.forEach((c) => { c.checkedAt = at; c.runs.push({ at, text: "Re-checked on request" }); });
}

/** The payer's reply as X12 271 segments, for the people who like to see it. */
export function as271(c: EligCheck, name: string) {
  const [first, ...rest] = name.split(" ");
  const last = rest.join(" ").toUpperCase();
  const amt = (n: number) => n.toFixed(2);
  const L = [
    `ST*271*0001*005010X279A1~`,
    `BHT*0022*11*${c.trace}*${c.checkedAt.slice(0, 10).replace(/-/g, "")}~`,
    `NM1*PR*2*${c.payer.toUpperCase().replace(/[^A-Z0-9 ]/g, "")}*****PI*${c.payer.replace(/[^A-Za-z]/g, "").slice(0, 5).toUpperCase()}~`,
    `NM1*IL*1*${last}*${first.toUpperCase()}****MI*${c.memberId}~`,
  ];
  const f = openFlags(c);
  if (f.some((x) => x.code === "member-id")) L.push(`AAA*N**72*C~`);
  L.push(`DTP*346*D8*${c.planStart.replace(/-/g, "")}~`);
  L.push(`EB*${c.coverage === "active" ? "1" : "6"}*IND*30**${c.plan.toUpperCase()}~`);
  if (f.some((x) => x.code === "replaced")) L.push(`EB*R*IND*30*HN*HUMANA GOLD PLUS HMO~`, `DTP*290*D8*${new Date().getFullYear()}1101~`);
  if (f.some((x) => x.code === "cob")) L.push(`EB*R*IND*30*C1*CIGNA OPEN ACCESS~`, `LS*2120~`, `NM1*PRP*2*CIGNA~`, `LE*2120~`);
  if (c.deductible.total) L.push(`EB*C*IND*30***23*${amt(c.deductible.total)}~`, `EB*C*IND*30***29*${amt(c.deductible.total - c.deductible.met)}~`);
  if (c.coinsurance) L.push(`EB*A*IND*30***27**${c.coinsurance.toFixed(2)}~`);
  if (c.copay) L.push(`EB*B*IND*${c.billed >= 600 ? "2" : "98"}***27*${amt(c.copay)}~`);
  if (c.oop.total) L.push(`EB*G*IND*30***23*${amt(c.oop.total)}~`, `EB*G*IND*30***29*${amt(Math.max(0, c.oop.total - c.oop.met))}~`);
  if (c.auth !== "not-required") L.push(`EB*1*IND*2*****Y*${c.network === "in" ? "Y" : "N"}~`);
  L.push(`SE*${L.length + 1}*0001~`);
  return L.join("\n");
}

export type CollectState = "none" | "due" | "requested" | "paid";
export function collectState(c: EligCheck): CollectState {
  if (c.estimate.patient <= 0) return "none";
  if (c.collect?.paidAt) return "paid";
  return c.collect?.requestedAt ? "requested" : "due";
}

/** Collects the patient's share up front: a text with the estimate and a pay link, or the card on file. */
export function collectShare(d: PracticeData, checkId: string, how: "text" | "card", now = new Date().toISOString()): string {
  const c = d.eligibility?.find((x) => x.id === checkId);
  if (!c || c.estimate.patient <= 0 || c.collect?.paidAt) return "";
  const p = d.patients.find((x) => x.id === c.patientId)!;
  const amt = c.estimate.patient;
  let text: string;
  if (how === "card") {
    recordPayment(d, { patientId: p.id, amount: amt, at: now, method: "Card on file", kind: c.copay && amt === c.copay ? "Copay" : "Estimated patient share" });
    c.collect = { ...c.collect, paidAt: now, paid: amt, method: "Card on file" };
    text = `$${amt.toLocaleString("en-US")} charged to the card on file before the visit`;
  } else {
    c.collect = { ...c.collect, requestedAt: now };
    text = `Estimate and pay link for $${amt.toLocaleString("en-US")} texted`;
  }
  const f = c.flags.find((x) => x.code === "estimate" && !x.fixedAt);
  if (f) { f.fixedAt = now; f.fixedText = text; }
  c.runs.push({ at: now, text });
  d.activity.unshift({ at: now, text: `Eligibility: ${p.name}, ${text.charAt(0).toLowerCase()}${text.slice(1)}`, module: "RCM" });
  return text;
}
