import { NextResponse } from "next/server";
import { stripeStatus, TAKE_FIXED, TAKE_RATE } from "@/lib/stripe-server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ ...stripeStatus(), takeRate: TAKE_RATE, takeFixed: TAKE_FIXED });
}
