import { NextResponse, type NextRequest } from "next/server";
import { OWNER_ID, SESSION_COOKIE, readSession } from "@/lib/auth-server";

// Two jobs:
// 1. Demo hosts (ARROW_DEMO_HOSTS, comma-separated, e.g. "demo.runonarrow.com") serve the sample-data app for sales
//    calls. Jan 1, 2027 (Yaniv: "no ability to access demo and no live demo"): only Arrow's own team can open it, with
//    the owner login (ARROW_OWNER_EMAIL). Everyone else, crawlers and customer accounts included, gets the sign-in page.
//    Once in, no server feature touches a real account: only the AI assistant (sample data, rate-limited) reaches the
//    server. Sign-up sends people to the real app.
// 2. Everywhere else, ARROW_REQUIRE_SIGNIN=true locks the staff app behind sign-in. Patient-facing links (portal,
//    booking, payment, intake, messages, records, video) and sign-in itself stay reachable. Opened without a link's own
//    details, the portal, booking page and family board only show a sample practice, so those need sign-in too.
const PUBLIC = /^\/(signin|signup|portal|book|tracker|pay\/|intake\/|msg\/|records\/|p\/|c\/|video\/|api\/auth|api\/billing\/webhook|manifest|opengraph-image|icons\/|welcome\/|favicon)/;
const DEMO_API_OPEN = /^\/api\/ai(\/|$)/;
const DEMO_TO_APP = /^\/(signup|onboarding)(\/|$)/;
// What a signed-out visitor can load on a demo host: the sign-in page, its form, and the browser's icon and manifest files.
const DEMO_SIGNIN = /^\/(signin\/?$|api\/auth\/login$|manifest|icons\/|welcome\/|favicon)/;
const SAMPLE_ONLY = /^\/(portal|book|tracker)\/?$/;
const DEMO_OFF = "Not available in the demo. Sign up to run Arrow for your own practice.";

const demoHosts = () =>
  (process.env.ARROW_DEMO_HOSTS || "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);

function isDemoHost(host: string | null) {
  const h = (host || "").split(":")[0].toLowerCase();
  return !!h && demoHosts().includes(h);
}

const signedIn = (request: NextRequest) => readSession(request.cookies.get(SESSION_COOKIE)?.value);

function toSignin(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/")) return NextResponse.json({ ok: false, reason: "Sign in first." }, { status: 401 });
  const to = new URL("/signin", request.url);
  to.searchParams.set("next", pathname + search);
  return NextResponse.redirect(to);
}

function demo(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (DEMO_TO_APP.test(pathname)) {
    const app = process.env.ARROW_APP_URL || "https://app.runonarrow.com";
    return NextResponse.redirect(new URL(pathname + search, app));
  }
  if (signedIn(request) !== OWNER_ID) {
    // "live" keeps the sign-in form switched on. A customer's session counts as signed out here.
    if (pathname === "/api/auth") return NextResponse.json({ signedIn: false, mode: "live", demo: true });
    return DEMO_SIGNIN.test(pathname) ? NextResponse.next() : toSignin(request);
  }
  if (pathname === "/signin") return NextResponse.redirect(new URL("/", request.url));
  if (pathname === "/api/auth/logout") return NextResponse.next();
  if (!pathname.startsWith("/api/") || DEMO_API_OPEN.test(pathname)) return NextResponse.next();
  if (pathname === "/api/auth") return NextResponse.json({ signedIn: false, mode: "off", demo: true });
  return NextResponse.json({ ok: false, mode: "off", demo: true, reason: DEMO_OFF }, { status: 403 });
}

export function proxy(request: NextRequest) {
  if (isDemoHost(request.headers.get("host"))) return demo(request);
  if (process.env.ARROW_REQUIRE_SIGNIN !== "true") return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  if (PUBLIC.test(pathname) && !(SAMPLE_ONLY.test(pathname) && !search)) return NextResponse.next();
  return signedIn(request) ? NextResponse.next() : toSignin(request);
}

export const config = {
  // Everything except Next's build output and files with an extension (images, fonts, audio).
  matcher: ["/((?!_next/static|_next/image|.*\\.[A-Za-z0-9]+$).*)"],
};
