import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight } from "next/font/google";
import "./brand-tokens.css";
import "./tokens.css";
import "./globals.css";
import "./apple-hig.css";
import "./companion.css";
import "./anatomy.css";
import "./dental.css";
import "./art.css";
import "./phone.css";
import "./frontdesk.css";
import { StoreProvider } from "@/lib/store";
import { Shell } from "@/components/Shell";

// Absolute URLs for share previews. Production uses its public address (app.runonarrow.com): the
// per-deployment and branch addresses sit behind Vercel's login, so iMessage, WhatsApp and Slack can't
// fetch preview images from them. Previews use the branch address, development uses localhost.
const host =
  (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  process.env.VERCEL_BRANCH_URL ||
  process.env.VERCEL_URL;
// Fonts are self-hosted at build time: no request to Google when the app loads.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const interTight = Inter_Tight({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-inter-tight", display: "swap" });
const DESCRIPTION = "Charting with an AI scribe, scheduling, inbox, billing, payments and growth in one app.";

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: "Arrow AI", template: "%s · Arrow AI" },
  description: DESCRIPTION,
  applicationName: "Arrow AI",
  robots: { index: false, follow: false },
  openGraph: { type: "website", siteName: "Arrow AI", title: "Arrow AI: your whole practice, under one roof", description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: "Arrow AI: your whole practice, under one roof", description: DESCRIPTION },
  // The A mark, centred at its real ratio. Safari's favourites use the apple-touch icon (also served at the root names
  // Safari asks for) and the mask icon; without them it shows a generic letter tile.
  icons: {
    icon: [{ url: "/icons/icon.svg?v=arrow7", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png?v=arrow7", sizes: "180x180" }],
    other: [{ rel: "mask-icon", url: "/icons/mask-icon.svg?v=arrow7", color: "#0E1A2F" }],
  },
  appleWebApp: { capable: true, title: "Arrow AI", statusBarStyle: "default" },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: [{ media: "(prefers-color-scheme: light)", color: "#FFFFFF" }, { media: "(prefers-color-scheme: dark)", color: "#000000" }] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable}`}>
      <body>
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
