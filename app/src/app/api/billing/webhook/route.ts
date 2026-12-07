import { NextResponse } from "next/server";
import Stripe from "stripe";
import { billingStripe, customerIdOf, saveSnapshot, snapshotOf, syncCustomer } from "@/lib/billing-server";

export const runtime = "nodejs";

// Stripe webhook: verifies the signature, then stores the subscription snapshot for the customer.
// Endpoint: <app>/api/billing/webhook. Secret: STRIPE_WEBHOOK_SECRET (whsec_…).
const HANDLED = new Set([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
  "customer.subscription.trial_will_end",
  "invoice.paid",
  "invoice.payment_failed",
]);

export async function POST(request: Request) {
  const s = billingStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return NextResponse.json({ ok: false, reason: "Billing webhooks aren't configured." }, { status: 503 });
  const sig = request.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ ok: false }, { status: 400 });
  const raw = await request.text();
  let event: Stripe.Event;
  try {
    event = await s.webhooks.constructEventAsync(raw, sig, secret);
  } catch {
    return NextResponse.json({ ok: false, reason: "Bad signature" }, { status: 400 });
  }
  if (!HANDLED.has(event.type)) return NextResponse.json({ ok: true, ignored: event.type });
  try {
    const obj = event.data.object as { object: string; customer?: string | Stripe.Customer | null };
    const customerId = customerIdOf(obj.customer);
    if (!customerId) return NextResponse.json({ ok: true, skipped: "no customer" });
    if (obj.object === "subscription") {
      // Events can arrive out of order, so re-read the subscription rather than trusting the payload's copy.
      const sub = await s.subscriptions.retrieve((obj as Stripe.Subscription).id);
      if (event.type === "customer.subscription.deleted" || sub.status === "canceled") await syncCustomer(s, customerId);
      else await saveSnapshot(s, snapshotOf(customerId, sub));
    } else {
      await syncCustomer(s, customerId);
    }
    if (event.type === "checkout.session.completed") {
      const practice = (obj as Stripe.Checkout.Session).metadata?.arrow_practice;
      if (practice) await s.customers.update(customerId, { metadata: { arrow_practice: practice } });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[arrow billing] webhook", event.type, e instanceof Error ? e.message : e);
    // 500 so Stripe retries.
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
