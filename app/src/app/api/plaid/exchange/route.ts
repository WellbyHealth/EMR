import { NextResponse } from "next/server";
import { plaid, PlaidError, plaidStatus, seal } from "@/lib/plaid-server";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

// Swaps the one-time public token from Plaid Link for an access token, server side. The access token is sealed
// before it goes back to the browser (see plaid-server.ts).
export async function POST(request: Request) {
  if (plaidStatus().mode === "off") return NextResponse.json({ ok: false, ...plaidStatus() }, { status: 400 });
  const limit = rateLimit(request, "plaid-exchange", 10, 60_000);
  if (!limit.ok) return NextResponse.json({ ok: false, reason: "Too many attempts. Try again in a minute." }, { status: 429 });
  let b: { publicToken?: unknown };
  try { b = await request.json(); } catch { return NextResponse.json({ ok: false, reason: "Bad request" }, { status: 400 }); }
  if (typeof b.publicToken !== "string" || !/^public-[\w-]{10,200}$/.test(b.publicToken)) return NextResponse.json({ ok: false, reason: "Bad public token" }, { status: 400 });
  try {
    const r = await plaid<{ access_token: string; item_id: string }>("/item/public_token/exchange", { public_token: b.publicToken });
    return NextResponse.json({ ok: true, token: seal({ accessToken: r.access_token, itemId: r.item_id }) });
  } catch (e) {
    const err = e instanceof PlaidError ? e : new PlaidError("UNKNOWN", "Couldn't connect the bank");
    console.error("[arrow plaid] exchange", err.code);
    return NextResponse.json({ ok: false, reason: err.message }, { status: err.status });
  }
}
