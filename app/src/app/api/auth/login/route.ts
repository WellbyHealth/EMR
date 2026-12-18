import { NextResponse } from "next/server";
import { ACTIVE, accountsByEmail, authStatus, authStripe, checkOwnerPassword, isOwnerLogin, normEmail, OWNER_ID, ownerConfigured, sessionCookie, signSession, validEmail, verifyPassword } from "@/lib/auth-server";
import { sharesBillingStripe } from "@/lib/auth-server";
import { signAccount, syncCustomer } from "@/lib/billing-server";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

const WRONG = "That email and password don't match an Arrow account.";

// Sign-in: email and password checked against the account stored on the practice's Stripe customer.
export async function POST(request: Request) {
  const s = authStripe();
  if (!s && !ownerConfigured()) return NextResponse.json({ ok: false, reason: authStatus().reason }, { status: 503 });
  let b: { email?: unknown; password?: unknown };
  try { b = await request.json(); } catch { return NextResponse.json({ ok: false, reason: "Bad request" }, { status: 400 }); }
  const email = normEmail(b.email);
  const password = typeof b.password === "string" ? b.password.slice(0, 200) : "";
  // Per address and per email, so one address can't guess at many accounts and many addresses can't guess at one.
  if (!rateLimit(request, "login", 10, 60_000).ok || !rateLimit(request, "login-email", 10, 15 * 60_000, email).ok) {
    return NextResponse.json({ ok: false, reason: "Too many attempts. Wait a few minutes and try again." }, { status: 429 });
  }
  if (!validEmail(email) || !password) return NextResponse.json({ ok: false, reason: WRONG }, { status: 401 });
  // The owner's login is checked first and never falls through to Stripe.
  if (isOwnerLogin(email)) {
    if (!(await checkOwnerPassword(password))) return NextResponse.json({ ok: false, reason: WRONG }, { status: 401 });
    const res = NextResponse.json({ ok: true, practice: "Arrow", billingToken: null });
    res.cookies.set(sessionCookie(signSession(OWNER_ID)));
    return res;
  }
  if (!s) return NextResponse.json({ ok: false, reason: authStatus().reason }, { status: 503 });
  try {
    const accounts = await accountsByEmail(s, email);
    let match = null;
    if (!accounts.length) await verifyPassword(password, null);
    for (const c of accounts) if (await verifyPassword(password, c.metadata.arrow_pw)) { match = c; break; }
    if (!match) return NextResponse.json({ ok: false, reason: WRONG }, { status: 401 });
    // Read the subscription fresh from Stripe at each sign-in, so a canceled plan can't sign in on a stale snapshot.
    const snap = await syncCustomer(s, match.id);
    if (!ACTIVE.has(snap.status)) {
      return NextResponse.json({ ok: false, inactive: true, reason: snap.status === "none" ? "This sign-up never finished checkout. Start again from sign-up." : "Your Arrow subscription isn't active. Email team@runonarrow.com and we'll sort it out." }, { status: 402 });
    }
    const res = NextResponse.json({ ok: true, practice: match.metadata.arrow_practice || match.name || null, billingToken: signAccount(match.id) });
    res.cookies.set(sessionCookie(signSession(match.id)));
    return res;
  } catch (e) {
    console.error("[arrow auth] login", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, reason: "Couldn't sign in right now. Try again in a moment." }, { status: 502 });
  }
}
