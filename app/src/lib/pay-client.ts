import posthog from "posthog-js";

export interface StripeStatus { mode: "test" | "off"; reason: string; takeRate: number; takeFixed: number }

export async function stripeStatus(): Promise<StripeStatus> {
  try {
    const r = await fetch("/api/stripe");
    return (await r.json()) as StripeStatus;
  } catch {
    return { mode: "off", reason: "Couldn't reach the payments service.", takeRate: 0.029, takeFixed: 0.3 };
  }
}

/** Starts Stripe Checkout (test mode). Returns an error message, or redirects the browser. */
export async function startCheckout(body: { patientId: string; payer: string; email?: string; practice: string; description: string; amount: number; returnPath: string }): Promise<string | null> {
  try {
    const r = await fetch("/api/stripe/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = (await r.json()) as { ok: boolean; url?: string; reason?: string };
    if (j.ok && j.url) { posthog.capture("patient_payment_checkout_started", { amount: body.amount, description: body.description }); window.location.assign(j.url); return null; }
    return j.reason ?? "Checkout couldn't start.";
  } catch (e) {
    return e instanceof Error ? e.message : "Checkout couldn't start.";
  }
}

export async function verifySession(id: string): Promise<{ paid: boolean; amount?: number; patientId?: string | null; id?: string }> {
  try {
    const r = await fetch(`/api/stripe/session?id=${encodeURIComponent(id)}`);
    return await r.json();
  } catch {
    return { paid: false };
  }
}
