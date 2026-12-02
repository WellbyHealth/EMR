import { ImageResponse } from "next/og";
import { A_PATH, BRAND, WORD_PATH } from "@/components/Brand";

export const OG_SIZE = { width: 1200, height: 630 };

/** Share card shown in iMessage, WhatsApp, SMS, Slack and email previews. */
export function ogImage({ eyebrow, title, sub, cta }: { eyebrow: string; title: string; sub: string; cta?: string }) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: BRAND.cream, padding: "64px 72px", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill={BRAND.red} /><path fill="#fff" transform="translate(14.89 47.69) scale(0.02971)" d={A_PATH} /></svg>
          <svg width={Math.round((50 * 4498) / 1918)} height="50" viewBox="63 -1500 4498 1918"><path fill={BRAND.ink} d={WORD_PATH} /></svg>
          <div style={{ marginLeft: "auto", fontSize: 26, color: "#6b6258" }}>{eyebrow}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, color: BRAND.ink, maxWidth: 1000 }}>{title}</div>
          <div style={{ fontSize: 34, lineHeight: 1.3, color: "#4a443d", maxWidth: 980 }}>{sub}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {cta ? <div style={{ display: "flex", background: BRAND.red, color: "#fff", fontSize: 30, fontWeight: 600, padding: "18px 34px", borderRadius: 999 }}>{cta}</div> : <div style={{ display: "flex" }} />}
          <div style={{ fontSize: 22, color: "#8a8076" }}>Prototype · sample data only</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
