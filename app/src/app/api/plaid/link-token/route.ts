import { NextResponse } from "next/server";
import { plaid, PlaidError, plaidStatus } from "@/lib/plaid-server";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { createHash } from "node:crypto";

export const runtime = "nodejs";

// Starts Plaid Link: a short-lived link token for the bank picker in the browser. Read-only Transactions access.
export async function POST(request: Request) {
  if (plaidStatus().mode === "off") return NextResponse.json({ ok: false, ...plaidStatus() }, { status: 400 });
  const limit = rateLimit(request, "plaid-link", 10, 60_000);
  if (!limit.ok) return NextResponse.json({ ok: false, reason: "Too many attempts. Try again in a minute." }, { status: 429 });
  // No logins yet, so the Plaid user id is an opaque hash, never a name or email.
  const user = createHash("sha256").update(`arrow:${clientIp(request)}`).digest("hex").slice(0, 32);
  try {
    const r = await plaid<{ link_token: string; expiration: string }>("/link/token/create", {
      client_name: "Arrow",
      language: "en",
      country_codes: ["US"],
      user: { client_user_id: user },
      products: ["transactions"],
      transactions: { days_requested: 90 },
    });
    return NextResponse.json({ ok: true, linkToken: r.link_token, expiration: r.expiration });
  } catch (e) {
    const err = e instanceof PlaidError ? e : new PlaidError("UNKNOWN", "Couldn't start Plaid");
    console.error("[arrow plaid] link-token", err.code);
    return NextResponse.json({ ok: false, reason: err.message }, { status: err.status });
  }
}
