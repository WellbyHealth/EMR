import { NextResponse } from "next/server";
import { billingStatus, billingStripe, planPrice, PLAN } from "@/lib/billing-server";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

// Starts Stripe Checkout for the Arrow plan: N practitioners x $149/month, 14-day free trial.
export async function POST(request: Request) {
  const s = billingStripe();
  if (!s) return NextResponse.json({ ok: false, ...billingStatus() }, { status: 400 });
  const limit = rateLimit(request, "billing-checkout", 10, 60_000);
  if (!limit.ok) return NextResponse.json({ ok: false, reason: "Too many attempts. Try again in a minute." }, { status: 429 });
  let b: { seats?: unknown; email?: unknown; practice?: unknown };
  try { b = await request.json(); } catch { return NextResponse.json({ ok: false, reason: "Bad request" }, { status: 400 }); }
  const seats = Math.floor(Number(b.seats));
  if (!Number.isFinite(seats) || seats < 1 || seats > PLAN.maxSeats) return NextResponse.json({ ok: false, reason: `Practitioners must be between 1 and ${PLAN.maxSeats}.` }, { status: 400 });
  const email = typeof b.email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) && b.email.length <= 120 ? b.email : undefined;
  const practice = typeof b.practice === "string" ? b.practice.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80) : "";
  const origin = new URL(request.url).origin;
  try {
    const session = await s.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: await planPrice(s), quantity: seats, adjustable_quantity: { enabled: true, minimum: 1, maximum: PLAN.maxSeats } }],
      subscription_data: {
        trial_period_days: PLAN.trialDays,
        // If the trial ends with no card on file, pause instead of creating an unpaid invoice.
        trial_settings: { end_behavior: { missing_payment_method: "pause" } },
        metadata: { arrow_practice: practice },
      },
      customer_email: email,
      metadata: { arrow_practice: practice },
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      success_url: `${origin}/billing?session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/billing?canceled=1`,
    });
    return NextResponse.json({ ok: true, url: session.url });
  } catch (e) {
    console.error("[arrow billing] checkout", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, reason: "Stripe couldn't start checkout. Nothing was charged." }, { status: 502 });
  }
}
