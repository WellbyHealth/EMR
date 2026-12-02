import { NextResponse } from "next/server";
import { stripe, stripeStatus } from "@/lib/stripe-server";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

interface Body { patientId: string; payer: string; email?: string; practice: string; description: string; amount: number; returnPath?: string }

export async function POST(request: Request) {
  const s = stripe();
  if (!s) return NextResponse.json({ ok: false, ...stripeStatus() }, { status: 400 });
  const limit = rateLimit(request, "checkout", 10, 60_000);
  if (!limit.ok) return NextResponse.json({ ok: false, reason: "Too many checkout attempts. Try again in a minute." }, { status: 429 });
  let b: Body;
  try { b = (await request.json()) as Body; } catch { return NextResponse.json({ ok: false, reason: "Bad request" }, { status: 400 }); }
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
  b = { ...b, patientId: text(b.patientId, 40), payer: text(b.payer, 80), practice: text(b.practice, 80), description: text(b.description, 120), email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(b.email, 120)) ? b.email : undefined };
  if (!/^[a-z0-9]{2,40}$/i.test(b.patientId)) return NextResponse.json({ ok: false, reason: "Bad request" }, { status: 400 });
  const cents = Math.round(Number(b.amount) * 100);
  if (!Number.isFinite(cents) || cents < 50 || cents > 1_000_000) return NextResponse.json({ ok: false, reason: "Amount must be between $0.50 and $10,000." }, { status: 400 });
  const origin = new URL(request.url).origin;
  // Same-site paths only ("/portal?..."), never "//other-site" or a backslash variant.
  const back = typeof b.returnPath === "string" && /^\/(?![/\\])[\w\-/?=&.%]*$/.test(b.returnPath) && b.returnPath.length < 200 ? b.returnPath : "/portal";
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
    console.error("[ariya stripe]", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, reason: "Stripe couldn't start checkout. Nothing was charged." }, { status: 502 });
  }
}
