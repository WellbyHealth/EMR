import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe-server";

export const runtime = "nodejs";

// Confirms a returning Checkout session so the app only records a payment Stripe says is paid.
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const s = stripe();
  if (!s || !/^cs_test_[A-Za-z0-9]{10,100}$/.test(id)) return NextResponse.json({ paid: false }, { status: 400 });
  try {
    const cs = await s.checkout.sessions.retrieve(id);
    return NextResponse.json({ paid: cs.payment_status === "paid", amount: (cs.amount_total ?? 0) / 100, patientId: cs.metadata?.ariya_patient ?? null, id: cs.id });
  } catch {
    return NextResponse.json({ paid: false }, { status: 404 });
  }
}
