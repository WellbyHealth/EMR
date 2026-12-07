import { NextResponse } from "next/server";
import { accountFrom, billingStripe, readSnapshot, syncCustomer } from "@/lib/billing-server";

export const runtime = "nodejs";

// The practice's subscription, read from the stored snapshot (kept current by webhooks).
// ?refresh=1 re-reads it from Stripe, for when a webhook hasn't arrived yet.
export async function GET(request: Request) {
  const s = billingStripe();
  const customerId = accountFrom(request);
  if (!s || !customerId) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const c = await s.customers.retrieve(customerId);
    if (c.deleted) return NextResponse.json({ ok: false }, { status: 404 });
    const refresh = new URL(request.url).searchParams.get("refresh") === "1";
    const snap = (!refresh && readSnapshot(c)) || (await syncCustomer(s, customerId));
    return NextResponse.json({ ok: true, subscription: { ...snap, email: c.email } });
  } catch (e) {
    console.error("[arrow billing] status", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
