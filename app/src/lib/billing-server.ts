import { createHmac, timingSafeEqual } from "node:crypto";
import Stripe from "stripe";

// Arrow's own subscription billing: what a practice pays Arrow. (Patient payments are separate, see stripe-server.ts.)
//
// Plan: $249 per clinician per month, 14-day free trial. RCM is billed separately at 5% of collections (not shown on the marketing site yet).
//
// Keys come only from env vars (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET). Test keys work out of the box.
// A live key is used only when ARROW_BILLING_LIVE=true is also set, so switching to live is a deliberate step.

export const PLAN = {
  name: "Arrow",
  perPractitioner: 249,
  trialDays: 14,
  lookupKey: "arrow_practitioner_monthly",
  maxSeats: 200,
} as const;

export type BillingMode = "test" | "live" | "off";

/**
 * The Stripe secret key. STRIPE_TEST_SECRET_KEY (sk_test_) is used until ARROW_BILLING_LIVE=true; then the live key
 * from STRIPE_SECRET_KEY, or STRIPE_API_KEY as it's named in the team's Vercel settings.
 */
export const stripeSecretKey = () => {
  const main = process.env.STRIPE_SECRET_KEY || process.env.STRIPE_API_KEY || "";
  return process.env.ARROW_BILLING_LIVE === "true" ? main : process.env.STRIPE_TEST_SECRET_KEY || main;
};

export function billingStatus(): { mode: BillingMode; reason: string; webhook: boolean } {
  const k = stripeSecretKey();
  const webhook = !!process.env.STRIPE_WEBHOOK_SECRET;
  if (!k) return { mode: "off", webhook, reason: "No Stripe secret key (STRIPE_SECRET_KEY or STRIPE_API_KEY) is set, so subscriptions can't start yet." };
  if (/^(sk|rk)_test_/.test(k)) return { mode: "test", webhook, reason: "No real cards are charged. Use card 4242 4242 4242 4242, any future date, any CVC." };
  if (/^(sk|rk)_live_/.test(k)) {
    return process.env.ARROW_BILLING_LIVE === "true"
      ? { mode: "live", webhook, reason: "Stripe live mode. Real cards are charged when the trial ends." }
      : { mode: "off", webhook, reason: "Only a live Stripe key is set, and ARROW_BILLING_LIVE isn't true, so billing stays off. Add STRIPE_TEST_SECRET_KEY (sk_test_…) to test." };
  }
  return { mode: "off", webhook, reason: "STRIPE_SECRET_KEY doesn't look like a Stripe secret key." };
}

let client: Stripe | null = null;
export function billingStripe(): Stripe | null {
  if (billingStatus().mode === "off") return null;
  client ??= new Stripe(stripeSecretKey(), { maxNetworkRetries: 1, appInfo: { name: "Arrow" } });
  return client;
}

/** The $249/clinician/month price. Found by lookup key, or created once on first use so no dashboard setup is needed. */
let priceId: string | null = null;
export async function planPrice(s: Stripe): Promise<string> {
  if (process.env.STRIPE_PRICE_ID) return process.env.STRIPE_PRICE_ID;
  if (priceId) return priceId;
  const found = await s.prices.list({ lookup_keys: [PLAN.lookupKey], active: true, limit: 1 });
  const existing = found.data[0];
  if (existing && existing.unit_amount === PLAN.perPractitioner * 100) return (priceId = existing.id);
  // A price under the lookup key at an older amount (e.g. $149) is replaced: a new price is created on the same product
  // and the lookup key moves to it, so new signups pay the current price. Stripe prices can't change, so the old one
  // stays active and existing subscriptions keep paying what they signed up at until someone moves them on purpose.
  const product = typeof existing?.product === "string" ? existing.product
    : (await s.products.create({ name: PLAN.name, description: "Arrow practice platform, per clinician", metadata: { arrow: "plan" } })).id;
  const price = await s.prices.create({
    product,
    currency: "usd",
    unit_amount: PLAN.perPractitioner * 100,
    recurring: { interval: "month" },
    lookup_key: PLAN.lookupKey,
    transfer_lookup_key: true,
    nickname: "Per clinician, monthly",
  });
  return (priceId = price.id);
}

/** Billing portal settings, created once via the API (Stripe needs one before the portal can open). */
let portalConfig: string | null = null;
export async function portalConfiguration(s: Stripe): Promise<string> {
  if (portalConfig) return portalConfig;
  const list = await s.billingPortal.configurations.list({ active: true, limit: 20 });
  const mine = list.data.find((c) => c.metadata?.arrow === "portal");
  const price = await planPrice(s);
  const product = (await s.prices.retrieve(price)).product as string;
  if (mine) {
    // Keep every plan price in the portal, so customers on an older price can still change seats.
    const listed = mine.features.subscription_update.products ?? [];
    const prices = listed.find((x) => x.product === product)?.prices ?? [];
    if (!prices.includes(price)) {
      await s.billingPortal.configurations.update(mine.id, {
        features: { subscription_update: { enabled: true, default_allowed_updates: ["quantity"], proration_behavior: "create_prorations", products: [...listed.filter((x) => x.product !== product).map((x) => ({ product: x.product, prices: x.prices })), { product, prices: [...prices, price] }] } },
      });
    }
    return (portalConfig = mine.id);
  }
  const cfg = await s.billingPortal.configurations.create({
    metadata: { arrow: "portal" },
    business_profile: { headline: "Manage your Arrow subscription" },
    features: {
      customer_update: { enabled: true, allowed_updates: ["email", "address", "name", "tax_id"] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end", cancellation_reason: { enabled: true, options: ["too_expensive", "missing_features", "switched_service", "unused", "other"] } },
      subscription_update: { enabled: true, default_allowed_updates: ["quantity"], proration_behavior: "create_prorations", products: [{ product, prices: [price] }] },
    },
  });
  return (portalConfig = cfg.id);
}

// ---------------------------------------------------------------------------------------------------------
// Account token. The app has no login yet, so after Stripe confirms a checkout the browser gets a signed
// token naming its Stripe customer. Only the server can mint one, so a guessed customer id opens nothing.

function signingKey(): string {
  return process.env.ARROW_BILLING_SECRET || process.env.STRIPE_WEBHOOK_SECRET || stripeSecretKey();
}
export function signAccount(customerId: string): string {
  const mac = createHmac("sha256", signingKey()).update(`arrow-billing:${customerId}`).digest("base64url");
  return `${customerId}.${mac}`;
}
export function readAccount(token: string | null | undefined): string | null {
  if (!token || !signingKey()) return null;
  const m = /^(cus_[A-Za-z0-9]{6,64})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!m) return null;
  const want = Buffer.from(signAccount(m[1]).split(".")[1]);
  const got = Buffer.from(m[2]);
  return want.length === got.length && timingSafeEqual(want, got) ? m[1] : null;
}
export const accountFrom = (request: Request) => readAccount(request.headers.get("x-arrow-billing"));

// ---------------------------------------------------------------------------------------------------------
// Subscription status store. Stripe holds the subscription; webhooks keep a small snapshot on the Stripe
// customer's metadata so the app reads one object. Swap this for the app database once it has one.

export interface Snapshot {
  customerId: string;
  subscriptionId: string | null;
  status: Stripe.Subscription.Status | "none";
  seats: number;
  trialEnd: string | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  practice: string | null;
  updatedAt: string;
}

const iso = (t: number | null | undefined) => (t ? new Date(t * 1000).toISOString() : null);

export function snapshotOf(customerId: string, sub: Stripe.Subscription | null, practice: string | null = null): Snapshot {
  const item = sub?.items.data[0];
  return {
    customerId,
    subscriptionId: sub?.id ?? null,
    status: sub?.status ?? "none",
    seats: item?.quantity ?? 0,
    trialEnd: iso(sub?.trial_end),
    periodEnd: iso(item?.current_period_end),
    cancelAtPeriodEnd: !!sub?.cancel_at_period_end,
    practice: practice ?? sub?.metadata?.arrow_practice ?? null,
    updatedAt: new Date().toISOString(),
  };
}

export async function saveSnapshot(s: Stripe, snap: Snapshot): Promise<void> {
  await s.customers.update(snap.customerId, {
    metadata: {
      arrow_subscription: snap.subscriptionId ?? "",
      arrow_status: snap.status,
      arrow_seats: String(snap.seats),
      arrow_trial_end: snap.trialEnd ?? "",
      arrow_period_end: snap.periodEnd ?? "",
      arrow_cancel_at_period_end: snap.cancelAtPeriodEnd ? "true" : "false",
      arrow_updated_at: snap.updatedAt,
    },
  });
}

export function readSnapshot(c: Stripe.Customer): Snapshot | null {
  const m = c.metadata ?? {};
  if (!m.arrow_status) return null;
  return {
    customerId: c.id,
    subscriptionId: m.arrow_subscription || null,
    status: m.arrow_status as Snapshot["status"],
    seats: Number(m.arrow_seats) || 0,
    trialEnd: m.arrow_trial_end || null,
    periodEnd: m.arrow_period_end || null,
    cancelAtPeriodEnd: m.arrow_cancel_at_period_end === "true",
    practice: m.arrow_practice || null,
    updatedAt: m.arrow_updated_at || "",
  };
}

/** Fetch the customer's current Arrow subscription straight from Stripe and store the snapshot. */
export async function syncCustomer(s: Stripe, customerId: string): Promise<Snapshot> {
  const subs = await s.subscriptions.list({ customer: customerId, status: "all", limit: 10 });
  const rank = (x: Stripe.Subscription) => ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"].indexOf(x.status);
  const live = subs.data.filter((x) => rank(x) >= 0).sort((a, b) => rank(a) - rank(b))[0] ?? subs.data[0] ?? null;
  const snap = snapshotOf(customerId, live);
  await saveSnapshot(s, snap);
  return snap;
}

export const customerIdOf = (c: string | Stripe.Customer | Stripe.DeletedCustomer | null | undefined) => (typeof c === "string" ? c : c?.id ?? null);
