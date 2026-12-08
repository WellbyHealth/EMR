import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// Baseline browser protections. vercel.live is the preview toolbar on Vercel preview deployments.
// cdn.plaid.com and *.plaid.com are Plaid Link, the bank picker in Ops & finance (script, its iframe, and its API calls).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://vercel.live https://cdn.plaid.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com https://vercel.live",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://vercel.live wss://*.pusher.com https://*.plaid.com",
  "frame-src https://vercel.live https://cdn.plaid.com https://*.plaid.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The old address forwards to the app's own domain. Preview and branch addresses are unaffected.
  async redirects() {
    return [
      { source: "/:path*", has: [{ type: "host", value: "ariya-app.vercel.app" }], destination: "https://app.runonarrow.com/:path*", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(self)" },
        ],
      },
    ];
  },
};

export default nextConfig;
