// Browser side of Arrow subscription billing. The signed account token from the server is kept in local storage.
const KEY = "arrow.billing.account";

export interface BillingStatus { mode: "test" | "live" | "off"; reason: string; webhook: boolean; plan: { perPractitioner: number; trialDays: number } }
export interface Subscription {
  customerId: string; subscriptionId: string | null; status: string; seats: number;
  trialEnd: string | null; periodEnd: string | null; cancelAtPeriodEnd: boolean; practice: string | null; email?: string | null;
}

export const billingToken = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const setToken = (t: string | null) => { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch {} };
const auth = (): HeadersInit => { const t = billingToken(); return t ? { "x-arrow-billing": t } : {}; };

export async function billingStatus(): Promise<BillingStatus> {
  try { return await (await fetch("/api/billing")).json(); }
  catch { return { mode: "off", reason: "Couldn't reach the billing service.", webhook: false, plan: { perPractitioner: 249, trialDays: 14 } }; }
}

/** Returns an error message, or redirects to Stripe Checkout. */
export async function startTrial(body: { seats: number; email?: string; practice: string }): Promise<string | null> {
  try {
    const j = await (await fetch("/api/billing/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).json();
    if (j.ok && j.url) { window.location.assign(j.url); return null; }
    return j.reason ?? "Checkout couldn't start.";
  } catch { return "Checkout couldn't start."; }
}

export async function confirmCheckout(sessionId: string): Promise<Subscription | null> {
  try {
    const j = await (await fetch(`/api/billing/session?id=${encodeURIComponent(sessionId)}`)).json();
    if (!j.ok) return null;
    setToken(j.token);
    return j.subscription;
  } catch { return null; }
}

export async function mySubscription(refresh = false): Promise<Subscription | null> {
  if (!billingToken()) return null;
  try {
    const r = await fetch(`/api/billing/status${refresh ? "?refresh=1" : ""}`, { headers: auth() });
    if (r.status === 401 || r.status === 404) { setToken(null); return null; }
    const j = await r.json();
    return j.ok ? j.subscription : null;
  } catch { return null; }
}

/** Returns an error message, or redirects to the Stripe Billing portal. */
export async function openPortal(): Promise<string | null> {
  try {
    const j = await (await fetch("/api/billing/portal", { method: "POST", headers: auth() })).json();
    if (j.ok && j.url) { window.location.assign(j.url); return null; }
    return j.reason ?? "The billing portal couldn't open.";
  } catch { return "The billing portal couldn't open."; }
}

export const forgetBillingAccount = () => setToken(null);
