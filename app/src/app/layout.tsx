import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Shell } from "@/components/Shell";

// Absolute URLs for share previews: the branch's Vercel URL on previews, localhost in development.
const host = process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
const DESCRIPTION = "Charting with an AI scribe, scheduling, inbox, billing, payments and growth in one app. Prototype running on sample data.";

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: "ARIYA", template: "%s · ARIYA" },
  description: DESCRIPTION,
  applicationName: "ARIYA",
  robots: { index: false, follow: false },
  openGraph: { type: "website", siteName: "ARIYA", title: "ARIYA: your whole practice, under one roof", description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: "ARIYA: your whole practice, under one roof", description: DESCRIPTION },
  icons: {
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: { capable: true, title: "ARIYA", statusBarStyle: "default" },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f8f4ee" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@500;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
