import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, readSession } from "@/lib/auth-server";

// Two jobs:
// 1. Demo hosts (ARROW_DEMO_HOSTS, comma-separated, e.g. "demo.runonarrow.com") serve the open sample-data demo
//    for sales calls; the website does not link to it. No sign-in there, and no server feature that touches a real account: only the AI
//    assistant (sample data, rate-limited) reaches the server. Sign-in and sign-up send people to the real app.
// 2. Everywhere else, ARROW_REQUIRE_SIGNIN=true locks the staff app behind sign-in. Patient-facing links (portal,
//    booking, payment, intake, messages, records, video) and sign-in itself stay reachable.
const PUBLIC = /^\/(signin|signup|portal|book|tracker|pay\/|intake\/|msg\/|records\/|p\/|c\/|video\/|api\/auth|api\/billing\/webhook|manifest|opengraph-image|icons\/|welcome\/|favicon)/;
const DEMO_API_OPEN = /^\/api\/ai(\/|$)/;
const DEMO_TO_APP = /^\/(signin|signup|onboarding)(\/|$)/;
const DEMO_OFF = "Not available in the demo. Sign up to run Arrow for your own practice.";

const demoHosts = () =>
  (process.env.ARROW_DEMO_HOSTS || "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);

function isDemoHost(host: string | null) {
  const h = (host || "").split(":")[0].toLowerCase();
  return !!h && demoHosts().includes(h);
}

function demo(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (DEMO_TO_APP.test(pathname)) {
    const app = process.env.ARROW_APP_URL || "https://app.runonarrow.com";
    return NextResponse.redirect(new URL(pathname + search, app));
  }
  if (!pathname.startsWith("/api/") || DEMO_API_OPEN.test(pathname)) return NextResponse.next();
  if (pathname === "/api/auth") return NextResponse.json({ signedIn: false, mode: "off", demo: true });
  return NextResponse.json({ ok: false, mode: "off", demo: true, reason: DEMO_OFF }, { status: 403 });
}

export function proxy(request: NextRequest) {
  if (isDemoHost(request.headers.get("host"))) return demo(request);
  if (process.env.ARROW_REQUIRE_SIGNIN !== "true") return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  if (PUBLIC.test(pathname)) return NextResponse.next();
  if (readSession(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ ok: false, reason: "Sign in first." }, { status: 401 });
  const to = new URL("/signin", request.url);
  to.searchParams.set("next", pathname + search);
  return NextResponse.redirect(to);
}

export const config = {
  // Everything except Next's build output and files with an extension (images, fonts, audio).
  matcher: ["/((?!_next/static|_next/image|.*\\.[A-Za-z0-9]+$).*)"],
};
