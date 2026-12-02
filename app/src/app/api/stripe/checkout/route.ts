import { NextResponse } from "next/server";
import { stripe, stripeStatus } from "@/lib/stripe-server";

export const runtime = "nodejs";

interface Body { patientId: string; payer: string; email?: string; practice: string; description: string; amount: number; returnPath?: string }

export async function POST(request: Request) {
  const s = stripe();
  if (!s) return NextResponse.json({ ok: false, ...stripeStatus() }, { status: 400 });
  let b: Body;
  try { b = (await request.json()) as Body; } catch { return NextResponse.json({ ok: false, reason: "Bad request" }, { status: 400 }); }
  const cents = Math.round(Number(b.amount) * 100);
  if (!Number.isFinite(cents) || cents < 50 || cents > 1_000_000) return NextResponse.json({ ok: false, reason: "Amount must be between $0.50 and $10,000." }, { status: 400 });
  const origin = new URL(request.url).origin;
  const back = b.returnPath && b.returnPath.startsWith("/") ? b.returnPath : "/portal";
  const sep = back.includes("?") ? "&" : "?";
  try {
    const session = await s.checkout.sessions.create({
      mode: "payment",
      line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: cents, product_data: { name: `${b.practice}: ${b.description}`.slice(0, 250) } } }],
      customer_email: b.email || undefined,
      // Sample data only: these are fictional patient ids, never real health information.
      metadata: { ariya_patient: b.patientId, ariya_prototype: "true" },
      success_url: `${origin}${back}${sep}paid={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${back}${sep}canceled=1`,
    });
    return NextResponse.json({ ok: true, url: session.url, id: session.id });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Stripe error";
    console.error("[ariya stripe]", msg);
    return NextResponse.json({ ok: false, reason: msg.slice(0, 200) }, { status: 502 });
  }
}
