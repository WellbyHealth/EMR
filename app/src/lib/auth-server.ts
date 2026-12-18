import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import Stripe from "stripe";
import { billingStripe, readSnapshot, syncCustomer, type Snapshot } from "@/lib/billing-server";

// Practice accounts and sign-in.
//
// The app has no database yet, so an account is the practice's Stripe customer: sign-up stores the email, practice
// name and a scrypt hash of the password on the customer (metadata only the Stripe account owner can read), and
// Checkout starts the subscription. Sign-in looks the customer up by email, checks the hash, and requires a
// subscription that is trialing, active or past due. The browser gets a signed, HttpOnly session cookie.
//
// Mode: sign-up and sign-in use the Stripe test key (STRIPE_TEST_SECRET_KEY) unless ARROW_SIGNUP_LIVE=true, which
// switches them to the same key as subscription billing. Test accounts and live accounts never mix.

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>;

export type AuthMode = "test" | "live" | "off";
export const SESSION_COOKIE = "arrow_session";
export const SESSION_HOURS = 12;
export const MIN_PASSWORD = 10;
/** Subscription states that may sign in. "past_due" keeps a practice working while Stripe retries the card. */
export const ACTIVE = new Set<Snapshot["status"]>(["trialing", "active", "past_due"]);

/** Billing's account token only works when sign-in and billing use the same Stripe account and mode. */
export const sharesBillingStripe = () => process.env.ARROW_SIGNUP_LIVE === "true";

let testClient: Stripe | null = null;
export function authStatus(): { mode: AuthMode; reason: string } {
  if (process.env.ARROW_SIGNUP_LIVE === "true") {
    const s = billingStripe();
    return s ? { mode: process.env.ARROW_BILLING_LIVE === "true" ? "live" : "test", reason: "" } : { mode: "off", reason: "Stripe isn't configured, so sign-up and sign-in are off." };
  }
  const k = process.env.STRIPE_TEST_SECRET_KEY ?? "";
  if (/^(sk|rk)_test_/.test(k)) return { mode: "test", reason: "Test mode: no real cards are charged. Use card 4242 4242 4242 4242, any future date, any CVC." };
  return { mode: "off", reason: "Sign-up isn't switched on yet. It needs STRIPE_TEST_SECRET_KEY (test mode) or ARROW_SIGNUP_LIVE=true (live)." };
}
export function authStripe(): Stripe | null {
  const st = authStatus();
  if (st.mode === "off") return null;
  if (process.env.ARROW_SIGNUP_LIVE === "true") return billingStripe();
  testClient ??= new Stripe(process.env.STRIPE_TEST_SECRET_KEY!, { maxNetworkRetries: 1, appInfo: { name: "Arrow" } });
  return testClient;
}

// ---------------------------------------------------------------------------------------------------------
// Passwords: scrypt, N=2^15, 16-byte salt, 32-byte key. Stored as "s1$<salt>$<hash>" (base64url).

const SCRYPT = { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw.normalize("NFKC"), salt, 32, SCRYPT);
  return `s1$${salt.toString("base64url")}$${key.toString("base64url")}`;
}
const DUMMY = "s1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
/** Checks a password against a stored hash. With no hash it still does the work, so timing doesn't reveal accounts. */
export async function verifyPassword(pw: string, stored: string | null | undefined): Promise<boolean> {
  const m = /^s1\$([A-Za-z0-9_-]{22})\$([A-Za-z0-9_-]{43})$/.exec(stored || DUMMY) ?? /^s1\$([A-Za-z0-9_-]{22})\$([A-Za-z0-9_-]{43})$/.exec(DUMMY)!;
  const want = Buffer.from(m[2], "base64url");
  const got = await scrypt(pw.normalize("NFKC"), Buffer.from(m[1], "base64url"), 32, SCRYPT);
  return !!stored && want.length === got.length && timingSafeEqual(want, got);
}

// ---------------------------------------------------------------------------------------------------------
// Session cookie: "<customer id>.<expiry seconds>.<HMAC>". Only the server can mint one.

function sessionKey(): string {
  return process.env.ARROW_AUTH_SECRET || process.env.ARROW_BILLING_SECRET || process.env.STRIPE_WEBHOOK_SECRET || process.env.STRIPE_TEST_SECRET_KEY || process.env.STRIPE_SECRET_KEY || "";
}
const mac = (body: string) => createHmac("sha256", sessionKey()).update(`arrow-session:${body}`).digest("base64url");

export function signSession(customerId: string, hours = SESSION_HOURS): string {
  const body = `${customerId}.${Math.floor(Date.now() / 1000) + hours * 3600}`;
  return `${body}.${mac(body)}`;
}
/** The signed-in customer id, or null for a missing, forged or expired cookie. */
export function readSession(value: string | null | undefined): string | null {
  if (!value || !sessionKey()) return null;
  const m = /^(cus_[A-Za-z0-9]{6,64})\.(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(value);
  if (!m) return null;
  const want = Buffer.from(mac(`${m[1]}.${m[2]}`));
  const got = Buffer.from(m[3]);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return Number(m[2]) > Date.now() / 1000 ? m[1] : null;
}
export function sessionFrom(request: Request): string | null {
  const raw = request.headers.get("cookie") ?? "";
  const hit = raw.split(/;\s*/).find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return readSession(hit ? decodeURIComponent(hit.slice(SESSION_COOKIE.length + 1)) : null);
}
export const sessionCookie = (value: string, maxAge = SESSION_HOURS * 3600) => ({
  name: SESSION_COOKIE, value, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge,
});

// ---------------------------------------------------------------------------------------------------------
// Owner login: one staff account for Arrow's own team, set by env vars instead of a Stripe customer, so the owner
// can sign in without a subscription. ARROW_OWNER_EMAIL is the email; ARROW_OWNER_PW_HASH is a hashPassword()
// value ("s1$..."), never the password itself. The session carries a reserved id that no Stripe customer can have.

export const OWNER_ID = "cus_arrowowner";
export const ownerEmail = () => normEmail(process.env.ARROW_OWNER_EMAIL);
export const ownerConfigured = () => !!ownerEmail() && /^s1\$/.test(process.env.ARROW_OWNER_PW_HASH ?? "");
export const isOwnerLogin = (email: string) => ownerConfigured() && email === ownerEmail();
export const checkOwnerPassword = (pw: string) => verifyPassword(pw, process.env.ARROW_OWNER_PW_HASH);

// ---------------------------------------------------------------------------------------------------------
// Accounts on Stripe customers.

export const normEmail = (e: unknown) => (typeof e === "string" ? e.trim().toLowerCase() : "");
export const validEmail = (e: string) => e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

/** Arrow accounts (customers with a password set) for this email, newest first. */
export async function accountsByEmail(s: Stripe, email: string): Promise<Stripe.Customer[]> {
  const list = await s.customers.list({ email, limit: 20 });
  return list.data.filter((c) => !!c.metadata?.arrow_pw).sort((a, b) => b.created - a.created);
}

/** The customer's subscription snapshot, read from metadata or fetched from Stripe when missing. */
export async function statusOf(s: Stripe, c: Stripe.Customer): Promise<Snapshot> {
  return readSnapshot(c) ?? (await syncCustomer(s, c.id));
}
