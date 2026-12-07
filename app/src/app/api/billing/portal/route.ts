import { NextResponse } from "next/server";
import { accountFrom, billingStripe, portalConfiguration } from "@/lib/billing-server";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

// Opens the Stripe Billing portal: change practitioner count, update card, see invoices, cancel.
export async function POST(request: Request) {
  const s = billingStripe();
  const customerId = accountFrom(request);
  if (!s || !customerId) return NextResponse.json({ ok: false, reason: "Start a subscription first." }, { status: 401 });
  if (!rateLimit(request, "billing-portal", 10, 60_000).ok) return NextResponse.json({ ok: false, reason: "Too many attempts. Try again in a minute." }, { status: 429 });
  try {
    const portal = await s.billingPortal.sessions.create({ customer: customerId, configuration: await portalConfiguration(s), return_url: `${new URL(request.url).origin}/billing?from=portal` });
    return NextResponse.json({ ok: true, url: portal.url });
  } catch (e) {
    console.error("[arrow billing] portal", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, reason: "Stripe couldn't open the billing portal." }, { status: 502 });
  }
}
