import { NextResponse } from "next/server";
import Stripe from "stripe";
import { billingStripe, customerIdOf, signAccount, snapshotOf, saveSnapshot } from "@/lib/billing-server";

export const runtime = "nodejs";

// After Checkout returns, confirm the session with Stripe and hand the browser its signed account token.
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const s = billingStripe();
  if (!s || !/^cs_(test|live)_[A-Za-z0-9]{10,100}$/.test(id)) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const cs = await s.checkout.sessions.retrieve(id, { expand: ["subscription"] });
    const customerId = customerIdOf(cs.customer);
    if (cs.mode !== "subscription" || cs.status !== "complete" || !customerId) return NextResponse.json({ ok: false }, { status: 409 });
    const practice = cs.metadata?.arrow_practice || null;
    if (practice) await s.customers.update(customerId, { metadata: { arrow_practice: practice } });
    const snap = snapshotOf(customerId, cs.subscription as Stripe.Subscription | null, practice);
    await saveSnapshot(s, snap);
    return NextResponse.json({ ok: true, token: signAccount(customerId), subscription: snap });
  } catch (e) {
    console.error("[arrow billing] session", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false }, { status: 404 });
  }
}
