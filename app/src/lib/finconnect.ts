// Finance connections: payroll providers and card programs, until Arrow runs payroll and issues cards itself.
//
// Payroll: each run from the provider (gross wages, employer taxes, benefits) feeds the P&L, and the same run exists
// as a Payroll bill so cash forecasts and the bank feed's "Transfer to Payroll" line tie out.
// Cards: every card transaction lands in Card spend with its program, card and cardholder, then in the P&L by category.
//
// Live paths (keys set on the server, see finconnect-server.ts): Gusto payrolls, Ramp and Brex card transactions.
// Amex and bank-issued cards come through Plaid with the bank accounts (credit accounts in a Plaid connection).
// Everything else, and every provider without keys, uses sample data shaped like the provider's, and says so.
import { uid } from "./format";
import { DAY, inLast } from "./metrics";
import type { Bill, FinConnection, FinProviderId, PayrollRun, PracticeData, SpendTxn } from "./types";

export interface FinProvider {
  id: FinProviderId;
  name: string;
  kind: "payroll" | "cards";
  /** How it connects in production, shown when picking it. */
  how: string;
  /** Can sync live today when the server has keys. */
  api: boolean;
  /** Connects through Plaid with the bank accounts. */
  viaPlaid?: boolean;
}

export const FIN_PROVIDERS: FinProvider[] = [
  { id: "gusto", name: "Gusto", kind: "payroll", api: true, how: "Gusto's API: payroll runs with wages, employer taxes and benefits, synced daily." },
  { id: "adp", name: "ADP RUN", kind: "payroll", api: false, how: "Through ADP Marketplace. Arrow's listing isn't live yet, so ADP shows sample payrolls for now." },
  { id: "rippling", name: "Rippling", kind: "payroll", api: false, how: "Through Rippling's app shop. Arrow's app isn't live yet, so Rippling shows sample payrolls for now." },
  { id: "paychex", name: "Paychex Flex", kind: "payroll", api: false, how: "Through Paychex's partner API. Not live yet, so Paychex shows sample payrolls for now." },
  { id: "ramp", name: "Ramp", kind: "cards", api: true, how: "Ramp's developer API: every card transaction with merchant, category, cardholder and receipt." },
  { id: "brex", name: "Brex", kind: "cards", api: true, how: "Brex's API: card transactions from the primary card account." },
  { id: "amex", name: "American Express", kind: "cards", api: false, viaPlaid: true, how: "Through Plaid, with your bank accounts. Sign in to your Amex business account in Plaid." },
  { id: "bank-card", name: "Bank card", kind: "cards", api: false, viaPlaid: true, how: "Business credit cards from Chase, Bank of America, Capital One and other banks, through Plaid with your bank accounts." },
];

export const finProvider = (id: FinProviderId) => FIN_PROVIDERS.find((p) => p.id === id)!;
export const payrollConnection = (d: PracticeData) => (d.finConnections ?? []).find((c) => c.kind === "payroll");
export const cardConnections = (d: PracticeData) => (d.finConnections ?? []).filter((c) => c.kind === "cards");

/** Splits a payroll's total employer cost into wages, employer taxes and benefits the way a small practice's usually breaks down. */
function splitCost(total: number) {
  const gross = Math.round((total / 1.135) * 100) / 100;
  const employerTaxes = Math.round(gross * 0.0845 * 100) / 100;
  const benefits = Math.round((total - gross - employerTaxes) * 100) / 100;
  return { gross, employerTaxes, benefits, net: Math.round(gross * 0.742 * 100) / 100 };
}

const ymd = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Sample payroll runs that match the practice's Payroll bills, so the P&L and cash agree. */
export function payrollFromBills(d: PracticeData, provider: FinProviderId): PayrollRun[] {
  const staff = 3;
  return d.bills.filter((b) => b.category === "Payroll").map((b) => {
    const t = new Date(b.due).getTime();
    const s = splitCost(b.amount);
    const clinicians = Math.round(s.gross * (d.providers.length * 7200) / (d.providers.length * 7200 + staff * 2300) * 100) / 100;
    return {
      id: b.id, provider, checkDate: b.due, periodStart: ymd(t - 16 * DAY), periodEnd: ymd(t - 2 * DAY),
      ...s, headcount: d.providers.length + staff, status: b.status === "paid" ? "processed" : "scheduled",
      byRole: [{ role: "Clinicians", amount: clinicians }, { role: "Medical assistants and front desk", amount: Math.round((s.gross - clinicians) * 0.68 * 100) / 100 }, { role: "Practice manager", amount: Math.round((s.gross - clinicians) * 0.32 * 100) / 100 }],
      source: "sample",
    } satisfies PayrollRun;
  });
}

const CARD_LABEL: Partial<Record<FinProviderId, string>> = { ramp: "Ramp", brex: "Brex", amex: "Amex", "bank-card": "Visa" };

/** Sample card transactions for a card program, shaped like what the program's API returns. */
export function sampleCardSpend(d: PracticeData, provider: FinProviderId): SpendTxn[] {
  const seed = [...provider].reduce((s, c) => s + c.charCodeAt(0), 0);
  let x = seed;
  const r = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  const people = [d.providers[0]?.name ?? "Dr. Lee", "Front desk", "Practice manager"];
  const merchants: [string, string][] = d.kind === "vet"
    ? [["Chewy", "Supplies"], ["Amazon Business", "Office supplies"], ["Google Workspace", "Software"], ["Meta Ads", "Marketing"], ["Costco", "Breakroom"], ["Uber", "Travel"]]
    : [["McKesson Medical", "Medical supplies"], ["Amazon Business", "Office supplies"], ["Google Ads", "Marketing"], ["Doximity", "Software"], ["Costco", "Breakroom"], ["Delta Air Lines", "Travel"], ["Uline", "Supplies"]];
  const last4 = String(1000 + (seed * 37) % 9000);
  return Array.from({ length: 9 }, (_, i) => {
    const [m, c] = merchants[Math.floor(r() * merchants.length)];
    const who = people[i % people.length];
    return {
      id: `${provider}-s${i}`, at: new Date(Date.now() - (i * 3 + Math.floor(r() * 3)) * DAY - Math.floor(r() * 8) * 3600000).toISOString(),
      merchant: m, category: c, amount: Math.round((24 + r() * 640) * 100) / 100, card: `${CARD_LABEL[provider] ?? "Card"} ··${last4}`,
      cardholder: who, receipt: r() < 0.7, source: provider,
    } satisfies SpendTxn;
  });
}

/** Connects a payroll provider with sample data. A practice has one payroll provider, so this replaces any other. */
export function connectSamplePayroll(d: PracticeData, provider: FinProviderId) {
  const name = finProvider(provider).name;
  d.finConnections = (d.finConnections ?? []).filter((c) => c.kind !== "payroll");
  const now = new Date().toISOString();
  d.finConnections.unshift({ id: uid("fin"), provider, kind: "payroll", mode: "sample", connectedAt: now, syncedAt: now });
  d.bills.forEach((b) => { if (b.category === "Payroll") b.vendor = `Payroll (${name})`; });
  d.payrollRuns = payrollFromBills(d, provider);
}

/** Connects a card program with sample data and brings its transactions into Card spend. */
export function connectSampleCards(d: PracticeData, provider: FinProviderId, detail?: string) {
  d.finConnections ??= [];
  if (d.finConnections.some((c) => c.provider === provider)) return;
  const now = new Date().toISOString();
  d.finConnections.push({ id: uid("fin"), provider, kind: "cards", mode: "sample", connectedAt: now, syncedAt: now, detail });
  d.spend = [...d.spend.filter((s) => s.source !== provider), ...sampleCardSpend(d, provider)].sort((a, b) => b.at.localeCompare(a.at));
}

/** Disconnecting a card program takes its transactions out of Card spend. Payroll history stays, as it does in accounting. */
export function disconnect(d: PracticeData, id: string) {
  const c = d.finConnections?.find((x) => x.id === id);
  if (!c) return;
  d.finConnections = d.finConnections!.filter((x) => x.id !== id);
  if (c.kind === "cards") d.spend = d.spend.filter((s) => s.source !== c.provider);
}

// ---------- live sync results (from /api/finance/sync)

export interface LiveRun { id: string; checkDate: string; periodStart: string; periodEnd: string; gross: number; employerTaxes: number; benefits: number; net: number; headcount: number; processed: boolean }
export interface LiveCardTxn { id: string; at: string; merchant: string; category: string; amount: number; card: string; cardholder?: string; receipt: boolean }

/** Live payroll replaces sample runs, and each run becomes the Payroll bill behind it so cash and the bank tie out. */
export function applyLivePayroll(d: PracticeData, provider: FinProviderId, runs: LiveRun[]) {
  const name = finProvider(provider).name;
  const now = new Date().toISOString();
  d.finConnections = (d.finConnections ?? []).filter((c) => c.kind !== "payroll");
  d.finConnections.unshift({ id: uid("fin"), provider, kind: "payroll", mode: "live", connectedAt: now, syncedAt: now });
  d.bills = d.bills.filter((b) => b.category !== "Payroll");
  d.payrollRuns = runs.map((r) => ({ id: `${provider}:${r.id}`, provider, checkDate: r.checkDate, periodStart: r.periodStart, periodEnd: r.periodEnd, gross: r.gross, employerTaxes: r.employerTaxes, benefits: r.benefits, net: r.net, headcount: r.headcount, status: r.processed ? "processed" : "scheduled", source: "live" }));
  d.payrollRuns.forEach((r) => d.bills.push({ id: r.id, vendor: `Payroll (${name})`, category: "Payroll", amount: Math.round((r.gross + r.employerTaxes + r.benefits) * 100) / 100, due: r.checkDate, status: r.status === "processed" ? "paid" : "scheduled", memo: `Pay period ${r.periodStart} to ${r.periodEnd}, ${r.headcount} people`, poMatch: true } satisfies Bill));
}

export function applyLiveCards(d: PracticeData, provider: FinProviderId, txns: LiveCardTxn[]) {
  const now = new Date().toISOString();
  d.finConnections ??= [];
  const c = d.finConnections.find((x) => x.provider === provider);
  if (c) { c.mode = "live"; c.syncedAt = now; c.error = undefined; }
  else d.finConnections.push({ id: uid("fin"), provider, kind: "cards", mode: "live", connectedAt: now, syncedAt: now });
  const kept = d.spend.filter((s) => s.source !== provider);
  d.spend = [...kept, ...txns.map((t) => ({ ...t, id: `${provider}:${t.id}`, source: provider }))].sort((a, b) => b.at.localeCompare(a.at));
}

// ---------- the P&L that Finance and the owner view share

export interface PnL {
  revenue: number;
  payroll: { gross: number; employerTaxes: number; benefits: number; total: number; runs: number; provider?: string };
  bills: { category: string; amount: number }[];
  cards: { category: string; amount: number }[];
  cardTotal: number;
  billTotal: number;
  expenses: number;
  net: number;
  margin: number;
}

/**
 * Profit and loss for the last `days`: revenue from payments, payroll from the payroll provider's runs,
 * vendor bills by category, and card spend by category. Totals match expensesLast() in metrics.ts.
 */
export function pnl(d: PracticeData, days: number, now = Date.now()): PnL {
  const revenue = d.payments.filter((p) => inLast(p.at, days, now)).reduce((s, p) => s + p.amount, 0);
  const due = d.bills.filter((b) => b.status !== "needs approval" && inLast(b.due, days, now));
  const payBills = due.filter((b) => b.category === "Payroll");
  const runs = (d.payrollRuns ?? []).filter((r) => payBills.some((b) => b.id === r.id));
  const payTotal = payBills.reduce((s, b) => s + b.amount, 0);
  // Runs give the split; a payroll bill with no run behind it counts as wages.
  const split = runs.reduce((a, r) => ({ gross: a.gross + r.gross, employerTaxes: a.employerTaxes + r.employerTaxes, benefits: a.benefits + r.benefits }), { gross: 0, employerTaxes: 0, benefits: 0 });
  split.gross += payTotal - (split.gross + split.employerTaxes + split.benefits);
  const group = (rows: { category: string; amount: number }[]) => {
    const m: Record<string, number> = {};
    rows.forEach((r) => (m[r.category] = (m[r.category] ?? 0) + r.amount));
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([category, amount]) => ({ category, amount }));
  };
  const bills = group(due.filter((b) => b.category !== "Payroll"));
  const cards = group(d.spend.filter((x) => inLast(x.at, days, now)));
  const billTotal = bills.reduce((s, x) => s + x.amount, 0);
  const cardTotal = cards.reduce((s, x) => s + x.amount, 0);
  const expenses = payTotal + billTotal + cardTotal;
  const conn = payrollConnection(d);
  return {
    revenue, payroll: { ...split, total: payTotal, runs: payBills.length, provider: conn ? finProvider(conn.provider).name : undefined },
    bills, cards, billTotal, cardTotal, expenses, net: revenue - expenses, margin: revenue > 0 ? ((revenue - expenses) / revenue) * 100 : 0,
  };
}

/** The next payroll that hasn't run yet. */
export function nextPayroll(d: PracticeData, now = Date.now()) {
  return (d.payrollRuns ?? []).filter((r) => r.status === "scheduled" && new Date(r.checkDate).getTime() >= now - DAY).sort((a, b) => a.checkDate.localeCompare(b.checkDate))[0];
}

/** Older saved practices: connect the payroll provider their bills already name, and label the existing cards as Amex. */
export function addFinanceConnections(d: PracticeData) {
  if (d.finConnections) return;
  const now = new Date(Date.now() - 40 * DAY).toISOString();
  d.finConnections = [
    { id: "fin-pay", provider: "gusto", kind: "payroll", mode: "sample", connectedAt: now, syncedAt: new Date(Date.now() - 3 * 3600000).toISOString() },
    { id: "fin-amex", provider: "amex", kind: "cards", mode: "sample", connectedAt: now, syncedAt: new Date(Date.now() - 3 * 3600000).toISOString(), detail: "Business Platinum, 3 cards" },
  ];
  const holder: Record<string, string> = { "2210": "Front desk", "8841": d.providers[0]?.name ?? "Owner", "5530": "Practice manager" };
  d.spend.forEach((s) => {
    if (s.source) return;
    s.source = "amex";
    const four = s.card.match(/(\d{4})$/)?.[1] ?? "";
    s.cardholder = holder[four];
    s.card = `Amex ··${four}`;
  });
  d.payrollRuns = payrollFromBills(d, "gusto");
}
