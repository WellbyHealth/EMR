import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// Bank feeds for Ops & finance through Plaid: Plaid Link in the browser, then a server-side token exchange.
//
// Keys come only from env vars, never from code or the browser:
// - PLAID_CLIENT_ID and PLAID_SECRET (the secret for the environment below)
// - PLAID_ENV: "sandbox" (default) or "production". Production is used only when ARROW_PLAID_LIVE=true is also set,
//   so connecting real bank accounts is a deliberate step, the same rule as live Stripe billing.
// - Optional PLAID_TOKEN_KEY: key used to seal access tokens. Falls back to a hash of PLAID_SECRET.
//
// There is no database yet, so the Plaid access token is sealed (AES-256-GCM) before it leaves the server.
// The browser keeps only the sealed blob and sends it back to sync; it can't read or use it against Plaid directly.

export type PlaidMode = "sandbox" | "production" | "off";

export function plaidEnv(): "sandbox" | "production" {
  return (process.env.PLAID_ENV ?? "").toLowerCase() === "production" && process.env.ARROW_PLAID_LIVE === "true" ? "production" : "sandbox";
}

export function plaidStatus(): { mode: PlaidMode; reason: string } {
  const id = process.env.PLAID_CLIENT_ID, secret = process.env.PLAID_SECRET;
  if (!id || !secret) return { mode: "off", reason: "No PLAID_CLIENT_ID and PLAID_SECRET set, so bank feeds use sample accounts and transactions." };
  if ((process.env.PLAID_ENV ?? "").toLowerCase() === "production" && process.env.ARROW_PLAID_LIVE !== "true") {
    return { mode: "sandbox", reason: "PLAID_ENV is production but ARROW_PLAID_LIVE isn't true, so Plaid stays in sandbox. Use username user_good and password pass_good." };
  }
  return plaidEnv() === "production"
    ? { mode: "production", reason: "Plaid production. Real bank accounts connect, read-only." }
    : { mode: "sandbox", reason: "Plaid sandbox: no real bank is touched. Pick any bank and sign in with user_good / pass_good." };
}

export class PlaidError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 502) { super(message); this.code = code; this.status = status; }
}

/** Calls the Plaid API. Credentials go in headers, never in logs. */
export async function plaid<T>(path: string, body: Record<string, unknown>): Promise<T> {
  if (plaidStatus().mode === "off") throw new PlaidError("NOT_CONFIGURED", "Plaid isn't configured", 400);
  const res = await fetch(`https://${plaidEnv()}.plaid.com${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID!,
      "PLAID-SECRET": process.env.PLAID_SECRET!,
      "Plaid-Version": "2020-09-14",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as T & { error_code?: string; error_message?: string; display_message?: string | null };
  if (!res.ok) throw new PlaidError(json.error_code ?? `HTTP_${res.status}`, json.display_message || json.error_message || `Plaid ${path} failed`, res.status >= 500 ? 502 : 400);
  return json;
}

const sealKey = () => createHash("sha256").update(`arrow-plaid:${process.env.PLAID_TOKEN_KEY || process.env.PLAID_SECRET || ""}`).digest();

/** Seals an access token (and the item it belongs to) so it can be kept in the browser until Arrow has a database. */
export function seal(v: { accessToken: string; itemId: string }): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", sealKey(), iv);
  const enc = Buffer.concat([c.update(JSON.stringify({ a: v.accessToken, i: v.itemId, e: plaidEnv() }), "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), enc.toString("base64url")].join(".");
}

export function unseal(token: unknown): { accessToken: string; itemId: string } | null {
  if (typeof token !== "string" || token.length > 2000) return null;
  const [v, iv, tag, enc] = token.split(".");
  if (v !== "v1" || !iv || !tag || !enc) return null;
  try {
    const d = createDecipheriv("aes-256-gcm", sealKey(), Buffer.from(iv, "base64url"));
    d.setAuthTag(Buffer.from(tag, "base64url"));
    const o = JSON.parse(Buffer.concat([d.update(Buffer.from(enc, "base64url")), d.final()]).toString("utf8")) as { a: string; i: string; e: string };
    // A token sealed in sandbox is never sent to production, and the other way round.
    if (o.e !== plaidEnv()) return null;
    return { accessToken: o.a, itemId: o.i };
  } catch {
    return null;
  }
}

// ---------- shapes Arrow uses (a small slice of Plaid's)

export interface PlaidAccount {
  account_id: string;
  name: string;
  official_name?: string | null;
  mask: string | null;
  type: string;
  subtype: string | null;
  balances: { current: number | null; available: number | null; iso_currency_code: string | null };
}

export interface PlaidTxn {
  transaction_id: string;
  account_id: string;
  amount: number; // positive = money out, negative = money in
  date: string;
  name?: string;
  merchant_name?: string | null;
  pending: boolean;
  personal_finance_category?: { primary: string; detailed: string } | null;
  counterparties?: { name: string; type: string }[];
}
