import { NextResponse } from "next/server";
import { ACTIVE, accountsByEmail, authStatus, authStripe, hashPassword, MIN_PASSWORD, normEmail, statusOf, validEmail } from "@/lib/auth-server";
import { planPrice, PLAN } from "@/lib/billing-server";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

// Sign-up: stores the account on a Stripe customer, then opens Stripe Checkout for the plan
// ($199 per clinician per month, 14-day free trial, card required). The account can sign in once Checkout completes.
export async function POST(request: Request) {
  const s = authStripe();
  if (!s) return NextResponse.json({ ok: false, reason: authStatus().reason }, { status: 503 });
  if (!rateLimit(request, "signup", 5, 60_000).ok) return NextResponse.json({ ok: false, reason: "Too many attempts. Try again in a minute." }, { status: 429 });
  let b: { email?: unknown; password?: unknown; practice?: unknown; seats?: unknown };
  try { b = await request.json(); } catch { return NextResponse.json({ ok: false, reason: "Bad request" }, { status: 400 }); }
  const email = normEmail(b.email);
  const password = typeof b.password === "string" ? b.password : "";
  const practice = typeof b.practice === "string" ? b.practice.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80) : "";
  const seats = Math.floor(Number(b.seats));
  if (!practice) return NextResponse.json({ ok: false, reason: "Enter your practice's name." }, { status: 400 });
  if (!validEmail(email)) return NextResponse.json({ ok: false, reason: "Enter a valid work email." }, { status: 400 });
  if (password.length < MIN_PASSWORD || password.length > 200) return NextResponse.json({ ok: false, reason: `Use a password of at least ${MIN_PASSWORD} characters.` }, { status: 400 });
  if (!Number.isFinite(seats) || seats < 1 || seats > PLAN.maxSeats) return NextResponse.json({ ok: false, reason: `Clinicians must be between 1 and ${PLAN.maxSeats}.` }, { status: 400 });
  const origin = new URL(request.url).origin;
  try {
    const existing = await accountsByEmail(s, email);
    for (const c of existing) {
      if (ACTIVE.has((await statusOf(s, c)).status)) return NextResponse.json({ ok: false, exists: true, reason: "There's already an Arrow account for this email. Sign in instead." }, { status: 409 });
    }
    // An earlier sign-up that never finished Checkout has no access, so it is reused with the new details.
    const pw = await hashPassword(password);
    const metadata = { arrow_practice: practice, arrow_pw: pw, arrow_account: "1" };
    const customer = existing[0]
      ? await s.customers.update(existing[0].id, { name: practice, metadata })
      : await s.customers.create({ email, name: practice, metadata });
    const session = await s.checkout.sessions.create({
      mode: "subscription",
      customer: customer.id,
      client_reference_id: customer.id,
      line_items: [{ price: await planPrice(s), quantity: seats, adjustable_quantity: { enabled: true, minimum: 1, maximum: PLAN.maxSeats } }],
      payment_method_collection: "always",
      subscription_data: { trial_period_days: PLAN.trialDays, trial_settings: { end_behavior: { missing_payment_method: "cancel" } }, metadata: { arrow_practice: practice } },
      metadata: { arrow_practice: practice, arrow_signup: "1" },
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      success_url: `${origin}/signup?session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/signup?canceled=1`,
    });
    return NextResponse.json({ ok: true, url: session.url });
  } catch (e) {
    console.error("[arrow auth] signup", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, reason: "Stripe couldn't start checkout. Nothing was charged." }, { status: 502 });
  }
}
