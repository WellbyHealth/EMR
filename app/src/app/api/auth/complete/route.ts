import { NextResponse } from "next/server";
import Stripe from "stripe";
import { ACTIVE, authStripe, sessionCookie, signSession } from "@/lib/auth-server";
import { sharesBillingStripe } from "@/lib/auth-server";
import { customerIdOf, saveSnapshot, signAccount, snapshotOf } from "@/lib/billing-server";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

// After Checkout returns to /signup, confirm the session with Stripe and sign the new practice in.
// Only a sign-up Checkout from the last 24 hours that Stripe says is complete counts.
export async function POST(request: Request) {
  const s = authStripe();
  if (!s) return NextResponse.json({ ok: false }, { status: 503 });
  if (!rateLimit(request, "signup-complete", 10, 60_000).ok) return NextResponse.json({ ok: false }, { status: 429 });
  let b: { session?: unknown };
  try { b = await request.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const id = typeof b.session === "string" ? b.session : "";
  if (!/^cs_(test|live)_[A-Za-z0-9]{10,100}$/.test(id)) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const cs = await s.checkout.sessions.retrieve(id, { expand: ["subscription", "customer"] });
    const customerId = customerIdOf(cs.customer);
    const customer = cs.customer as Stripe.Customer | null;
    const fresh = Date.now() / 1000 - cs.created < 24 * 3600;
    if (cs.mode !== "subscription" || cs.status !== "complete" || cs.metadata?.arrow_signup !== "1" || !customerId || !customer?.metadata?.arrow_pw || !fresh) {
      return NextResponse.json({ ok: false }, { status: 409 });
    }
    const snap = snapshotOf(customerId, cs.subscription as Stripe.Subscription | null, customer.metadata.arrow_practice || null);
    await saveSnapshot(s, snap);
    if (!ACTIVE.has(snap.status)) return NextResponse.json({ ok: false, reason: "The subscription didn't start. Try again from sign-up." }, { status: 402 });
    const res = NextResponse.json({ ok: true, practice: snap.practice, email: customer.email, billingToken: sharesBillingStripe() ? signAccount(customerId) : null });
    res.cookies.set(sessionCookie(signSession(customerId)));
    return res;
  } catch (e) {
    console.error("[arrow auth] complete", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false }, { status: 404 });
  }
}
