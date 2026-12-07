import Stripe from "stripe";

// Prototype rule: only Stripe TEST keys are ever used. A live key is refused so no real card can be charged.
export function stripeStatus(): { mode: "test" | "off"; reason: string } {
  const k = process.env.STRIPE_TEST_SECRET_KEY || process.env.STRIPE_SECRET_KEY || process.env.STRIPE_API_KEY;
  if (!k) return { mode: "off", reason: "No STRIPE_SECRET_KEY set, so payments use Arrow's built-in simulated checkout." };
  if (/^(sk|rk)_live_/.test(k)) return { mode: "off", reason: "A live Stripe key was found and ignored. This prototype only accepts test keys." };
  if (!/^(sk|rk)_test_/.test(k)) return { mode: "off", reason: "STRIPE_SECRET_KEY doesn't look like a Stripe test key." };
  return { mode: "test", reason: "Stripe test mode. Use card 4242 4242 4242 4242, any future date, any CVC." };
}

export function stripe(): Stripe | null {
  return stripeStatus().mode === "test" ? new Stripe((process.env.STRIPE_TEST_SECRET_KEY || process.env.STRIPE_SECRET_KEY || process.env.STRIPE_API_KEY)!) : null;
}

/** Arrow's take rate on patient payments, shown to the practice. In production this is a Stripe Connect application fee. */
export { TAKE_RATE_DEFAULT as TAKE_RATE, TAKE_FIXED_DEFAULT as TAKE_FIXED } from "./fees";
