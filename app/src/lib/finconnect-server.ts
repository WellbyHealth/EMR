// Server side of Finance connections: payroll from Gusto, card transactions from Ramp and Brex.
//
// Keys come only from env vars, never from code or the browser. Each provider is off until its keys are set,
// and then Finance's "Connect" syncs real data instead of sample data:
// - Gusto: GUSTO_ACCESS_TOKEN and GUSTO_COMPANY_UUID. GUSTO_ENV=production uses api.gusto.com; anything else uses
//   Gusto's demo environment (api.gusto-demo.com). Gusto access tokens are short-lived; production needs the OAuth
//   flow with refresh tokens stored server side, which waits on Arrow's database.
// - Ramp: RAMP_CLIENT_ID and RAMP_CLIENT_SECRET (client credentials, scope transactions:read). RAMP_API_BASE overrides
//   https://api.ramp.com (for example https://demo-api.ramp.com for Ramp's sandbox).
// - Brex: BREX_API_TOKEN (user token with transactions.card.readonly). BREX_API_BASE overrides https://api.brex.com.
//
// Amex and bank-issued cards don't need anything here: they come through Plaid with the bank accounts.

import type { LiveCardTxn, LiveRun } from "./finconnect";

export type LiveProvider = "gusto" | "ramp" | "brex";

export function finStatus(): Record<LiveProvider, { live: boolean; reason: string }> {
  const e = process.env;
  return {
    gusto: e.GUSTO_ACCESS_TOKEN && e.GUSTO_COMPANY_UUID
      ? { live: true, reason: (e.GUSTO_ENV ?? "").toLowerCase() === "production" ? "Gusto production" : "Gusto demo environment" }
      : { live: false, reason: "No GUSTO_ACCESS_TOKEN and GUSTO_COMPANY_UUID set, so payroll uses sample runs." },
    ramp: e.RAMP_CLIENT_ID && e.RAMP_CLIENT_SECRET
      ? { live: true, reason: `Ramp API (${rampBase()})` }
      : { live: false, reason: "No RAMP_CLIENT_ID and RAMP_CLIENT_SECRET set, so Ramp uses sample transactions." },
    brex: e.BREX_API_TOKEN
      ? { live: true, reason: `Brex API (${brexBase()})` }
      : { live: false, reason: "No BREX_API_TOKEN set, so Brex uses sample transactions." },
  };
}

export class FinError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const rampBase = () => (process.env.RAMP_API_BASE || "https://api.ramp.com").replace(/\/$/, "");
const brexBase = () => (process.env.BREX_API_BASE || "https://api.brex.com").replace(/\/$/, "");
const gustoBase = () => ((process.env.GUSTO_ENV ?? "").toLowerCase() === "production" ? "https://api.gusto.com" : "https://api.gusto-demo.com");

const num = (v: unknown) => { const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : 0; return Number.isFinite(n) ? n : 0; };
const str = (v: unknown, f = "") => (typeof v === "string" ? v : f);
const ymd = (t: number) => new Date(t).toISOString().slice(0, 10);

async function getJson(url: string, init: RequestInit, who: string): Promise<unknown> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(15_000) });
  if (r.status === 401 || r.status === 403) throw new FinError(401, `${who} refused the credentials. Check the keys set in Vercel.`);
  if (!r.ok) throw new FinError(502, `${who} returned ${r.status}.`);
  return r.json();
}

/** Gusto: processed and upcoming regular payrolls for the last 90 days and the next 30, with totals. */
export async function gustoPayrolls(): Promise<LiveRun[]> {
  const now = Date.now();
  const q = new URLSearchParams({ processing_statuses: "processed,unprocessed", include: "totals", start_date: ymd(now - 90 * 86400000), end_date: ymd(now + 30 * 86400000), per: "100" });
  const body = await getJson(`${gustoBase()}/v1/companies/${encodeURIComponent(process.env.GUSTO_COMPANY_UUID!)}/payrolls?${q}`, {
    // Without GUSTO_API_VERSION, Gusto answers with the app's minimum API version.
    headers: { authorization: `Bearer ${process.env.GUSTO_ACCESS_TOKEN}`, accept: "application/json", ...(process.env.GUSTO_API_VERSION ? { "X-Gusto-API-Version": process.env.GUSTO_API_VERSION } : {}) },
  }, "Gusto");
  const list = Array.isArray(body) ? body : [];
  return list.slice(0, 100).map((p: Record<string, unknown>) => {
    const t = (p.totals ?? {}) as Record<string, unknown>;
    const period = (p.pay_period ?? {}) as Record<string, unknown>;
    const comps = Array.isArray(p.employee_compensations) ? p.employee_compensations : [];
    return {
      id: str(p.payroll_uuid ?? p.uuid ?? p.payroll_id, String(Math.random())),
      checkDate: `${str(p.check_date, ymd(now))}T12:00:00`,
      periodStart: str(period.start_date), periodEnd: str(period.end_date),
      gross: num(t.gross_pay), employerTaxes: num(t.employer_taxes), benefits: num(t.benefits),
      net: num(t.net_pay), headcount: comps.length, processed: p.processed === true,
    };
  });
}

let rampToken: { token: string; until: number } | null = null;
async function rampAuth() {
  if (rampToken && rampToken.until > Date.now() + 60_000) return rampToken.token;
  const basic = Buffer.from(`${process.env.RAMP_CLIENT_ID}:${process.env.RAMP_CLIENT_SECRET}`).toString("base64");
  const body = await getJson(`${rampBase()}/developer/v1/token`, {
    method: "POST", headers: { authorization: `Basic ${basic}`, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", scope: "transactions:read" }),
  }, "Ramp") as { access_token?: string; expires_in?: number };
  if (!body.access_token) throw new FinError(502, "Ramp didn't return an access token.");
  rampToken = { token: body.access_token, until: Date.now() + (body.expires_in ?? 3600) * 1000 };
  return rampToken.token;
}

/** Ramp: card transactions from the last 60 days (up to 5 pages). */
export async function rampTransactions(): Promise<LiveCardTxn[]> {
  const token = await rampAuth();
  const out: LiveCardTxn[] = [];
  let url: string | null = `${rampBase()}/developer/v1/transactions?${new URLSearchParams({ from_date: new Date(Date.now() - 60 * 86400000).toISOString(), page_size: "100" })}`;
  for (let i = 0; url && i < 5; i++) {
    const body = await getJson(url, { headers: { authorization: `Bearer ${token}`, accept: "application/json" } }, "Ramp") as { data?: Record<string, unknown>[]; page?: { next?: string | null } };
    (body.data ?? []).forEach((t) => {
      const holder = (t.card_holder ?? {}) as Record<string, unknown>;
      out.push({
        id: str(t.id), at: str(t.user_transaction_time ?? t.settlement_date, new Date().toISOString()),
        merchant: str(t.merchant_name, "Card purchase"), category: str(t.sk_category_name, "Other"), amount: num(t.amount),
        card: `Ramp ··${str(t.card_id).slice(-4)}`, cardholder: [holder.first_name, holder.last_name].filter(Boolean).join(" ") || undefined,
        receipt: Array.isArray(t.receipts) && t.receipts.length > 0,
      });
    });
    const next = body.page?.next;
    url = next && next.startsWith(rampBase()) ? next : null;
  }
  return out;
}

/** Brex: settled purchases and refunds on the primary card account from the last 60 days (up to 5 pages). */
export async function brexTransactions(): Promise<LiveCardTxn[]> {
  const out: LiveCardTxn[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < 5; i++) {
    const q = new URLSearchParams({ limit: "100", posted_at_start: new Date(Date.now() - 60 * 86400000).toISOString() });
    if (cursor) q.set("cursor", cursor);
    const body = await getJson(`${brexBase()}/v2/transactions/card/primary?${q}`, { headers: { authorization: `Bearer ${process.env.BREX_API_TOKEN}`, accept: "application/json" } }, "Brex") as { items?: Record<string, unknown>[]; next_cursor?: string | null };
    (body.items ?? []).forEach((t) => {
      const type = str(t.type);
      if (type && !["PURCHASE", "REFUND", "CHARGEBACK"].includes(type)) return;
      const amt = (t.amount ?? {}) as Record<string, unknown>;
      const merchant = (t.merchant ?? {}) as Record<string, unknown>;
      out.push({
        id: str(t.id), at: `${str(t.posted_at_date, ymd(Date.now()))}T12:00:00`,
        merchant: str(merchant.raw_descriptor ?? t.description, "Card purchase"), category: "Other",
        amount: num(amt.amount) / 100, card: `Brex ··${str(t.card_id).slice(-4)}`, receipt: false,
      });
    });
    cursor = body.next_cursor ?? null;
    if (!cursor) break;
  }
  return out;
}
