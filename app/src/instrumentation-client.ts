import posthog from "posthog-js";

// Leave missing tokens unset and leave the client uninitialized rather than passing an empty or placeholder key.
const rawToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const token = rawToken?.trim();

// Internal visits are not tracked, as on the marketing sites (website/api/ph.js): browsers marked with ?internal=1
// (the arw_internal cookie on .runonarrow.com), Vercel preview deployments, and automated or headless browsers.
function isInternalVisit(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const { hostname, search } = window.location;
    const onSite = /(^|\.)runonarrow\.com$/.test(hostname);
    const flag = new URLSearchParams(search).get("internal");
    const domain = onSite ? ";domain=.runonarrow.com" : "";
    if (flag === "0") document.cookie = "arw_internal=;path=/;max-age=0" + domain;
    if (flag === "1") document.cookie = "arw_internal=1;path=/;max-age=34560000;samesite=lax" + domain;
    if (flag !== "0" && /(^|;\s*)arw_internal=1(;|$)/.test(document.cookie)) return true;
    if (hostname.endsWith(".vercel.app")) return true;
    return Boolean(navigator.webdriver) || /headless|bot\b|bot\/|crawl|spider|lighthouse|playwright|puppeteer|selenium|screenshot/i.test(navigator.userAgent);
  } catch {
    return false;
  }
}

if (token && !isInternalVisit()) {
  posthog.init(token, {
    api_host: "/ingest",
    ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.includes("eu.") ? "https://eu.posthog.com" : "https://us.posthog.com", // The PostHog app for your region
    // Include the defaults option as required by PostHog
    defaults: "2026-08-30",
    // Enables capturing unhandled exceptions via Error Tracking
    capture_exceptions: true,
    // Arrow screens hold patient health information, and PostHog has no BAA here: no autocapture (it records
    // clicked text), no session replay, all text and attributes masked, and only the named events this app sends.
    autocapture: false,
    disable_session_recording: true,
    mask_all_text: true,
    mask_all_element_attributes: true,
    person_profiles: "identified_only",
    // Turn on debug in development mode
    debug: process.env.NODE_ENV === "development",
  });
} else if (process.env.NODE_ENV === "development") {
  console.error("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured");
}
