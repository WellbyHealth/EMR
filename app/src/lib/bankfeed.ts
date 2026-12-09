import { TAKE_FIXED_DEFAULT, TAKE_RATE_DEFAULT } from "./fees";
import type { BankTxn, PracticeData } from "./types";

// The bank side of Finance. Statement lines come from Plaid (or sample data shaped like Plaid's), and each one is
// reconciled against what Arrow already knows: Stripe payouts of patient payments, insurance deposits (ERA/EFT) of paid
// claims, bills paid, card statements, and transfers between the practice's own accounts.

const DAY = 86400000;
const ymd = (t: number | string) => new Date(t).toISOString().slice(0, 10);
const round = (n: number) => Math.round(n * 100) / 100;

export type MatchStatus = "matched" | "coded" | "review";
export interface Recon {
  status: MatchStatus;
  category: string;
  /** What the line was matched to, in words: "Stripe payout, 14 payments". */
  match?: string;
  /** Link to the record in Arrow, when there is one. */
  href?: string;
  /** For lines that need review: what Arrow thinks it is. */
  hint?: string;
}

// ---------- what Arrow expects to see on the statement

export interface Payout { date: string; amount: number; count: number; gross: number }
export interface EraDeposit { payer: string; date: string; amount: number; claims: number }

/** Card and online payments settle as one Stripe payout per day, two days later, net of fees. */
export function expectedPayouts(d: PracticeData, now = Date.now()): Payout[] {
  const byDay = new Map<string, { gross: number; fee: number; count: number }>();
  d.payments.filter((p) => p.method !== "Insurance (ERA)" && new Date(p.at).getTime() <= now).forEach((p) => {
    const k = ymd(p.at);
    const g = byDay.get(k) ?? { gross: 0, fee: 0, count: 0 };
    g.gross += p.amount; g.fee += p.amount * TAKE_RATE_DEFAULT + TAKE_FIXED_DEFAULT; g.count++;
    byDay.set(k, g);
  });
  return [...byDay.entries()].map(([day, g]) => ({ date: ymd(new Date(day).getTime() + 2 * DAY), amount: round(g.gross - g.fee), count: g.count, gross: round(g.gross) }));
}

/** Insurance pays by EFT: one deposit per payer per remit day, the total of that day's ERA postings. */
export function expectedEra(d: PracticeData, now = Date.now()): EraDeposit[] {
  const m = new Map<string, EraDeposit>();
  d.payments.filter((p) => p.method === "Insurance (ERA)" && new Date(p.at).getTime() <= now).forEach((p) => {
    const payer = d.claims.find((c) => p.kind.endsWith(c.id))?.payer ?? "Insurance";
    const k = `${payer}|${ymd(p.at)}`;
    const e = m.get(k) ?? { payer, date: ymd(p.at), amount: 0, claims: 0 };
    e.amount = round(e.amount + p.amount); e.claims++;
    m.set(k, e);
  });
  return [...m.values()];
}

// ---------- sample statement lines

/** A month of statement lines that tie out to the sample practice, plus a couple that need a human. */
export function sampleFeed(d: PracticeData, now = Date.now()): BankTxn[] {
  const out: BankTxn[] = [];
  const since = now - 30 * DAY;
  const op = d.accounts[0]?.id ?? "acc1", pay = d.accounts[1]?.id ?? op, res = d.accounts[2]?.id ?? op;
  let n = 0;
  // Sample lines carry a full timestamp so they roll forward with the rest of the sample practice each day.
  const add = (t: Omit<BankTxn, "id" | "source">) => {
    const at = `${t.date.slice(0, 10)}T12:00:00.000Z`;
    if (new Date(at).getTime() >= since && new Date(at).getTime() <= now) out.push({ id: `btx${++n}`, source: "sample", ...t, date: at });
  };
  expectedPayouts(d, now).forEach((p) => add({ accountId: op, date: p.date, amount: p.amount, name: "Stripe", description: `STRIPE TRANSFER ST-${p.date.replace(/-/g, "").slice(2)}${p.count}`, pfc: "TRANSFER_IN/TRANSFER_IN_ACCOUNT_TRANSFER" }));
  expectedEra(d, now).forEach((e) => add({ accountId: op, date: ymd(new Date(e.date).getTime() + DAY), amount: e.amount, name: e.payer === "Insurance" ? "Insurance EFT" : e.payer, description: `${e.payer.toUpperCase()} HCCLAIMPMT TRN*1*${e.date.replace(/-/g, "")}`, pfc: "INCOME/INCOME_OTHER_INCOME" }));
  d.bills.filter((b) => b.status === "paid").forEach((b) => {
    const payroll = b.category === "Payroll";
    if (payroll) add({ accountId: op, date: ymd(new Date(b.due).getTime() - 2 * DAY), amount: -b.amount, name: "Transfer to Payroll", description: `ONLINE TRANSFER TO PAYROLL ··${d.accounts[1]?.last4 ?? ""}`, pfc: "TRANSFER_OUT/TRANSFER_OUT_ACCOUNT_TRANSFER" });
    if (payroll) add({ accountId: pay, date: ymd(new Date(b.due).getTime() - 2 * DAY), amount: b.amount, name: "Transfer from Operating", description: `ONLINE TRANSFER FROM OPERATING ··${d.accounts[0]?.last4 ?? ""}`, pfc: "TRANSFER_IN/TRANSFER_IN_ACCOUNT_TRANSFER" });
    add({ accountId: payroll ? pay : op, date: ymd(b.due), amount: -b.amount, name: b.vendor.replace(/ \(.*\)/, ""), description: payroll ? "GUSTO PAYROLL NET+TAX" : `ACH DEBIT ${b.vendor.toUpperCase().slice(0, 22)} ${b.id}`, pfc: payroll ? "GENERAL_SERVICES/GENERAL_SERVICES_OTHER_GENERAL_SERVICES" : b.category === "Rent" ? "RENT_AND_UTILITIES/RENT_AND_UTILITIES_RENT" : "GENERAL_MERCHANDISE/GENERAL_MERCHANDISE_OTHER_GENERAL_MERCHANDISE" });
  });
  const cardTotal = round(d.spend.filter((s) => new Date(s.at).getTime() > since).reduce((s, x) => s + x.amount, 0));
  if (cardTotal > 0) add({ accountId: op, date: ymd(now - 3 * DAY), amount: -cardTotal, name: "Card payment", description: "BUSINESS CARD AUTOPAY", pfc: "LOAN_PAYMENTS/LOAN_PAYMENTS_CREDIT_CARD_PAYMENT" });
  add({ accountId: res, date: ymd(now - 7 * DAY), amount: round((d.accounts[2]?.balance ?? 30000) * 0.041 / 12), name: "Interest paid", description: "INTEREST PAYMENT", pfc: "INCOME/INCOME_INTEREST_EARNED" });
  add({ accountId: op, date: ymd(now - 11 * DAY), amount: -35, name: "Wire fee", description: "OUTGOING WIRE FEE", pfc: "BANK_FEES/BANK_FEES_WIRE_TRANSFER_FEES" });
  // Two that don't tie out, so there's something to review.
  add({ accountId: op, date: ymd(now - 4 * DAY), amount: 1840, name: "Mobile deposit", description: "MOBILE DEPOSIT REF 88213", pfc: "INCOME/INCOME_OTHER_INCOME" });
  add({ accountId: op, date: ymd(now - 6 * DAY), amount: -612.4, name: "Medline", description: "ACH DEBIT MEDLINE INDUSTRIES 7741", pfc: "MEDICAL/MEDICAL_OTHER_MEDICAL" });
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/** Plaid personal finance category to the practice's chart of accounts. */
export function categoryFor(pfc = "", name = ""): string {
  const [primary, detailed = ""] = pfc.split("/");
  if (/INTEREST/.test(detailed)) return "Interest";
  if (/CREDIT_CARD_PAYMENT/.test(detailed)) return "Card payment";
  if (/RENT$|_RENT/.test(detailed)) return "Rent";
  if (primary !== "TRANSFER_IN" && primary !== "TRANSFER_OUT" && /payroll|gusto|adp/i.test(name)) return "Payroll";
  switch (primary) {
    case "INCOME": return "Deposits";
    case "TRANSFER_IN": case "TRANSFER_OUT": return "Transfers";
    case "BANK_FEES": return "Bank fees";
    case "LOAN_PAYMENTS": return "Loan payments";
    case "RENT_AND_UTILITIES": return "Rent and utilities";
    case "MEDICAL": return "Medical supplies";
    case "GENERAL_MERCHANDISE": case "HOME_IMPROVEMENT": return "Supplies";
    case "FOOD_AND_DRINK": return "Meals";
    case "TRAVEL": case "TRANSPORTATION": return "Travel";
    case "GENERAL_SERVICES": return "Services";
    case "GOVERNMENT_AND_NON_PROFIT": return "Taxes and fees";
    case "ENTERTAINMENT": case "PERSONAL_CARE": return "Other";
    default: return "Uncategorized";
  }
}

export const CATEGORIES = ["Deposits", "Patient payments", "Insurance deposits", "Transfers", "Payroll", "Rent", "Rent and utilities", "Medical supplies", "Supplies", "Software", "Marketing", "Services", "Meals", "Travel", "Bank fees", "Interest", "Card payment", "Loan payments", "Taxes and fees", "Owner draw", "Other"];

/** No record in Arrow is expected for these, so a categorized line is done. */
const SELF_EXPLAINED = new Set(["Transfers", "Bank fees", "Interest"]);

const words = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !["inc", "the", "ach", "debit", "llc", "medical", "group"].includes(w));
const near = (a: string, b: string, before: number, after: number) => { const dd = (new Date(a).getTime() - new Date(b).getTime()) / DAY; return dd >= -before && dd <= after; };
const close = (a: number, b: number) => Math.abs(a - b) <= Math.max(1, Math.abs(b) * 0.005);

/** Ties every statement line to a record in Arrow where it can, and says why where it can't. */
export function reconcile(d: PracticeData, txns = d.bankTxns ?? [], now = Date.now()): Map<string, Recon> {
  const payouts = expectedPayouts(d, now), eras = expectedEra(d, now);
  const usedP = new Set<Payout>(), usedE = new Set<EraDeposit>(), usedB = new Set<string>();
  const since = now - 45 * DAY;
  // The sample autopay pays off the Amex statement; Ramp and Brex settle from their own accounts.
  const cardTotal = round(d.spend.filter((s) => (s.source ?? "amex") === "amex" && new Date(s.at).getTime() > now - 30 * DAY).reduce((s, x) => s + x.amount, 0));
  const out = new Map<string, Recon>();
  for (const t of txns) {
    const text = `${t.name} ${t.description ?? ""}`;
    const cat = categoryFor(t.pfc, text);
    let r: Recon | undefined;
    if (t.amount > 0 && /stripe/i.test(text)) {
      const p = payouts.find((x) => !usedP.has(x) && close(t.amount, x.amount) && near(t.date, x.date, 2, 3));
      if (p) { usedP.add(p); r = { status: "matched", category: "Patient payments", match: `Stripe payout, ${p.count} payment${p.count === 1 ? "" : "s"} (${money2(p.gross)} less fees)`, href: "/rcm" }; }
      else r = { status: "review", category: "Patient payments", hint: "A Stripe deposit that doesn't match a payout Arrow expected" };
    } else if (t.amount > 0 && (/HCCLAIMPMT|\bEFT\b|\bERA\b/i.test(text) || d.claims.some((c) => text.toLowerCase().includes(c.payer.toLowerCase().split(" ")[0])))) {
      const e = eras.find((x) => !usedE.has(x) && close(t.amount, x.amount) && near(t.date, x.date, 1, 4));
      if (e) { usedE.add(e); r = { status: "matched", category: "Insurance deposits", match: `${e.payer === "Insurance" ? "Insurance" : e.payer} remit, ${e.claims} claim${e.claims === 1 ? "" : "s"} posted`, href: "/rcm" }; }
      else r = { status: "review", category: "Insurance deposits", hint: "Insurance money with no matching remit (ERA) yet" };
    } else if (t.amount < 0 && /card (auto)?pay|CREDIT_CARD_PAYMENT/i.test(`${text} ${t.pfc}`) && cardTotal > 0 && close(-t.amount, cardTotal)) {
      r = { status: "matched", category: "Card payment", match: "Card statement, every Amex charge in Card spend" };
    } else if (t.amount < 0) {
      const b = d.bills.find((x) => !usedB.has(x.id) && x.status !== "needs approval" && new Date(x.due).getTime() > since && close(-t.amount, x.amount) && near(t.date, x.due, 4, 4) && (words(x.vendor).some((w) => text.toLowerCase().includes(w)) || text.includes(x.id)));
      if (b) { usedB.add(b.id); r = { status: "matched", category: b.category, match: `Bill ${b.id}${b.status === "scheduled" ? ", cleared the bank (mark paid)" : ""}`, href: "/finance" }; }
    }
    if (!r) r = SELF_EXPLAINED.has(cat) ? { status: "coded", category: cat, match: cat === "Transfers" ? "Between your own accounts" : "Coded automatically" } : { status: "review", category: cat, hint: t.amount > 0 ? "Money in with no payment, payout or remit behind it" : "No bill or receipt in Arrow for this" };
    if (t.reviewed && r.status === "review") r = { status: "coded", category: t.reviewed, match: "Reviewed by your team" };
    out.set(t.id, r);
  }
  return out;
}

const money2 = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Money in and out of the bank per week, oldest first. Moves between the practice's own accounts are left out. */
export function weeklyFlow(txns: BankTxn[], recon: Map<string, Recon>, weeks = 4, now = Date.now()) {
  return Array.from({ length: weeks }, (_, i) => {
    const start = now - (weeks - i) * 7 * DAY, end = start + 7 * DAY;
    const w = txns.filter((t) => { const x = new Date(t.date).getTime(); return x >= start && x < end && recon.get(t.id)?.category !== "Transfers"; });
    return { label: new Date(start).toLocaleDateString("en-US", { month: "short", day: "numeric" }), inn: w.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0), out: -w.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0) };
  });
}
